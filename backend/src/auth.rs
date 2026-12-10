use crate::types::AppState;
use axum::{
    extract::{Query, State},
    response::{IntoResponse, Redirect},
};
use axum_extra::extract::cookie::{Cookie, CookieJar, SameSite};
use openidconnect::{
    AuthorizationCode, CsrfToken, EndpointMaybeSet, EndpointNotSet, EndpointSet, Nonce,
    PkceCodeChallenge, PkceCodeVerifier, Scope, TokenResponse,
    core::{CoreAuthenticationFlow, CoreClient, CoreProviderMetadata},
    reqwest,
};
use serde::Deserialize;
use time::Duration;
use uuid::Uuid;
pub struct OidcClient {
    pub client: CoreClient<
        EndpointSet,
        EndpointNotSet,
        EndpointNotSet,
        EndpointNotSet,
        EndpointMaybeSet,
        EndpointMaybeSet,
    >,
    pub http_client: reqwest::Client,
}

impl OidcClient {
    pub async fn new() -> Option<Self> {
        let client_id = std::env::var("AUTHENTIK_CLIENT_ID").ok()?;
        let client_secret = std::env::var("AUTHENTIK_CLIENT_SECRET").ok()?;
        let issuer_url = std::env::var("AUTHENTIK_ISSUER_URL").ok()?;

        let issuer = openidconnect::IssuerUrl::new(issuer_url).ok()?;

        let http_client = reqwest::ClientBuilder::new()
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .ok()?;

        let provider_metadata = CoreProviderMetadata::discover_async(issuer, &http_client)
            .await
            .ok()?;

        let client = CoreClient::from_provider_metadata(
            provider_metadata,
            openidconnect::ClientId::new(client_id),
            Some(openidconnect::ClientSecret::new(client_secret)),
        )
        .set_redirect_uri(
            openidconnect::RedirectUrl::new(
                std::env::var("APP_URL").unwrap_or_default() + "/auth/callback",
            )
            .ok()?,
        );

        Some(Self {
            client,
            http_client,
        })
    }
}

#[derive(Deserialize)]
pub struct CallbackParams {
    pub code: String,
    pub state: String,
}

pub async fn login(State(state): State<AppState>, jar: CookieJar) -> (CookieJar, Redirect) {
    let oidc_client = &state.oidc_client;
    let Some(oidc) = oidc_client else {
        return (jar, Redirect::to("/"));
    };

    let (pkce_challenge, pkce_verifier) = PkceCodeChallenge::new_random_sha256();
    let (auth_url, csrf_token, nonce) = oidc
        .client
        .authorize_url(
            CoreAuthenticationFlow::AuthorizationCode,
            CsrfToken::new_random,
            Nonce::new_random,
        )
        .add_scope(Scope::new("openid".to_string()))
        .add_scope(Scope::new("profile".to_string()))
        .add_scope(Scope::new("email".to_string()))
        .set_pkce_challenge(pkce_challenge)
        .url();

    let pkce_secret = pkce_verifier.secret().clone();
    let jar = jar
        .add(
            Cookie::build(("pkce_verifier", pkce_secret))
                .http_only(true)
                .same_site(SameSite::Lax)
                .secure(true)
                .build(),
        )
        .add(
            Cookie::build(("csrf_token", csrf_token.secret().clone()))
                .http_only(true)
                .same_site(SameSite::Lax)
                .secure(true)
                .build(),
        )
        .add(
            Cookie::build(("nonce", nonce.secret().clone()))
                .http_only(true)
                .same_site(SameSite::Lax)
                .secure(true)
                .build(),
        );

    (jar, Redirect::to(auth_url.as_str()))
}

pub async fn callback(
    State(state): State<AppState>,
    Query(params): Query<CallbackParams>,
    jar: CookieJar,
) -> (CookieJar, Redirect) {
    let pool = &state.pool;
    let oidc_client = &state.oidc_client;
    let Some(oidc) = oidc_client else {
        tracing::error!("OIDC client not initialised");
        return (jar, Redirect::to("/"));
    };

    let app_url = std::env::var("APP_URL").unwrap_or_default();

    let stored_csrf = if let Some(c) = jar.get("csrf_token") {
        c.value().to_string()
    } else {
        tracing::error!("callback: csrf_token cookie missing");
        return (jar, Redirect::to(&format!("{app_url}/auth/error")));
    };

    if stored_csrf != params.state {
        tracing::error!(
            "callback: CSRF mismatch: stored={} received={}",
            stored_csrf,
            params.state
        );
        return (jar, Redirect::to(&format!("{app_url}/auth/error")));
    }

    let pkce_verifier = if let Some(c) = jar.get("pkce_verifier") {
        PkceCodeVerifier::new(c.value().to_string())
    } else {
        tracing::error!("callback: pkce_verifier cookie missing");
        return (jar, Redirect::to(&format!("{app_url}/auth/error")));
    };

    let nonce = if let Some(c) = jar.get("nonce") {
        Nonce::new(c.value().to_string())
    } else {
        tracing::error!("callback: nonce cookie missing");
        return (jar, Redirect::to(&format!("{app_url}/auth/error")));
    };

    let code_request = match oidc
        .client
        .exchange_code(AuthorizationCode::new(params.code))
    {
        Ok(r) => r,
        Err(e) => {
            tracing::error!("callback: token endpoint not configured: {:?}", e);
            return (jar, Redirect::to(&format!("{app_url}/auth/error")));
        }
    };

    let token_response = match code_request
        .set_pkce_verifier(pkce_verifier)
        .request_async(&oidc.http_client)
        .await
    {
        Ok(t) => t,
        Err(e) => {
            tracing::error!("callback: token exchange failed: {:?}", e);
            return (jar, Redirect::to(&format!("{app_url}/auth/error")));
        }
    };

    let Some(id_token) = token_response.id_token() else {
        tracing::error!("callback: no id_token in response");
        return (jar, Redirect::to(&format!("{app_url}/auth/error")));
    };

    let claims = match id_token.claims(&oidc.client.id_token_verifier(), &nonce) {
        Ok(c) => c,
        Err(e) => {
            tracing::error!("callback: id_token claims verification failed: {:?}", e);
            return (jar, Redirect::to(&format!("{app_url}/auth/error")));
        }
    };

    let sub = claims.subject().as_str().to_string();
    let display_name = claims.preferred_username().map(|u| u.as_str().to_string());
    let email = claims.email().map(|e| e.as_str().to_string());

    tracing::info!("callback: authenticated sub={}", sub);

    let user_id: Uuid =
        match sqlx::query_file_scalar!("queries/users/upsert_user.sql", sub, display_name, email)
            .fetch_one(pool.as_ref())
            .await
        {
            Ok(id) => id,
            Err(e) => {
                tracing::error!("callback: db upsert failed: {:?}", e);
                return (jar, Redirect::to(&format!("{app_url}/auth/error")));
            }
        };

    tracing::info!("callback: user_id={}", user_id);

    let jar = jar
        .remove(Cookie::from("pkce_verifier"))
        .remove(Cookie::from("csrf_token"))
        .remove(Cookie::from("nonce"))
        .add(
            Cookie::build(("user_id", user_id.to_string()))
                .http_only(true)
                .same_site(SameSite::Lax)
                .secure(true)
                .path("/")
                .max_age(Duration::days(30))
                .build(),
        );

    (jar, Redirect::to(&app_url))
}

pub async fn ensure_user_id_middleware(
    State(state): State<AppState>,
    jar: CookieJar,
    headers: axum::http::HeaderMap,
    mut request: axum::extract::Request,
    next: axum::middleware::Next,
) -> impl IntoResponse {
    let pool = &state.pool;

    // Check if user_id is already in the request cookies
    let has_user_id_in_request = request
        .headers()
        .get(axum::http::header::COOKIE)
        .and_then(|c| c.to_str().ok())
        .is_some_and(|c| c.contains("user_id="));

    if has_user_id_in_request {
        let response = next.run(request).await;
        return (jar, response).into_response();
    }

    let uid = match headers.get("x-authentik-uid").and_then(|v| v.to_str().ok()) {
        Some(u) if !u.is_empty() => u.to_string(),
        _ => {
            tracing::warn!("ensure_user_id_middleware: x-authentik-uid missing or empty");
            let response = next.run(request).await;
            return (jar, response).into_response();
        }
    };

    let username = headers
        .get("x-authentik-username")
        .and_then(|v| v.to_str().ok())
        .map(std::string::ToString::to_string);

    let email = headers
        .get("x-authentik-email")
        .and_then(|v| v.to_str().ok())
        .map(std::string::ToString::to_string);

    let user_id: Option<uuid::Uuid> =
        sqlx::query_file_scalar!("queries/users/upsert_user.sql", uid, username, email)
            .fetch_one(pool.as_ref())
            .await
            .ok();

    if let Some(id) = user_id {
        tracing::info!(
            "ensure_user_id_middleware: re-issued user_id cookie for sub={}",
            uid
        );

        // 1. Inject into request header so downstream handlers see it immediately
        let new_cookie_val = format!("user_id={id}");
        let has_existing = request
            .headers()
            .get(axum::http::header::COOKIE)
            .and_then(|c| c.to_str().ok())
            .is_some_and(|c| c.contains("user_id="));

        if !has_existing {
            if let Some(existing) = request.headers_mut().get_mut(axum::http::header::COOKIE) {
                let val = existing.to_str().unwrap_or("");
                *existing = format!("{val}; {new_cookie_val}").parse().unwrap();
            } else {
                request
                    .headers_mut()
                    .insert(axum::http::header::COOKIE, new_cookie_val.parse().unwrap());
            }
        }

        // 2. Run the request (consumes request and next)
        let mut response = next.run(request).await;

        // 3. Add Set-Cookie to the response so the browser remembers it for future requests
        let cookie = format!("user_id={id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000");
        response
            .headers_mut()
            .append(axum::http::header::SET_COOKIE, cookie.parse().unwrap());

        (jar, response).into_response()
    } else {
        tracing::error!(
            "ensure_user_id_middleware: db upsert failed for sub={}",
            uid
        );
        let response = next.run(request).await;
        (jar, response).into_response()
    }
}

// should probably figure something else out
pub async fn dev_auth_middleware(
    mut request: axum::extract::Request,
    next: axum::middleware::Next,
) -> impl axum::response::IntoResponse {
    let has_user_id = request
        .headers()
        .get(axum::http::header::COOKIE)
        .and_then(|c| c.to_str().ok())
        .is_some_and(|c| c.contains("user_id="));

    if !has_user_id {
        let dev_user_id = "00000000-0000-0000-0000-000000000001";
        let new_cookie = format!("user_id={dev_user_id}");

        if let Some(existing) = request.headers_mut().get_mut(axum::http::header::COOKIE) {
            let val = existing.to_str().unwrap_or("");
            *existing = format!("{val}; {new_cookie}").parse().unwrap();
        } else {
            request
                .headers_mut()
                .insert(axum::http::header::COOKIE, new_cookie.parse().unwrap());
        }
    }

    // Run the request
    let mut response = next.run(request).await;

    // Set it on the response so the browser remembers it
    if !has_user_id {
        let dev_user_id = "00000000-0000-0000-0000-000000000001";
        let cookie =
            format!("user_id={dev_user_id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000");
        response
            .headers_mut()
            .append(axum::http::header::SET_COOKIE, cookie.parse().unwrap());
    }

    response
}
