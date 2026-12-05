use axum_extra::extract::cookie::CookieJar;
use chrono::{Local, NaiveDate, Utc};
use chrono_tz::Tz;

pub(crate) fn client_date(jar: Option<&CookieJar>) -> NaiveDate {
    jar.and_then(|j| j.get("client_timezone"))
        .map(axum_extra::extract::cookie::Cookie::value)
        .and_then(|tz_str| tz_str.parse::<Tz>().ok())
        .map_or_else(
            || Local::now().date_naive(),
            |tz| Utc::now().with_timezone(&tz).date_naive(),
        )
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum_extra::extract::cookie::Cookie;

    fn jar_with_timezone(tz: &str) -> CookieJar {
        CookieJar::new().add(Cookie::new("client_timezone", tz.to_string()))
    }

    #[test]
    fn resolves_date_from_valid_timezone_cookie() {
        let jar = jar_with_timezone("Pacific/Kiritimati"); // UTC+14, always ahead of UTC's calendar date
        let today_utc = Utc::now().date_naive();
        let resolved = client_date(Some(&jar));

        // Kiritimati is always at or ahead of UTC's date; never behind.
        assert!(resolved >= today_utc);
    }

    #[test]
    fn falls_back_to_server_local_time_when_no_jar_given() {
        let expected = Local::now().date_naive();
        let resolved = client_date(None);
        assert_eq!(resolved, expected);
    }

    #[test]
    fn falls_back_to_server_local_time_when_cookie_missing() {
        let jar = CookieJar::new();
        let expected = Local::now().date_naive();
        let resolved = client_date(Some(&jar));
        assert_eq!(resolved, expected);
    }

    #[test]
    fn falls_back_to_server_local_time_when_cookie_value_is_unparseable() {
        let jar = jar_with_timezone("Not/A_Real_Zone");
        let expected = Local::now().date_naive();
        let resolved = client_date(Some(&jar));
        assert_eq!(resolved, expected);
    }
}
