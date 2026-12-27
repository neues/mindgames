use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize)]
pub struct NoulCriteria {
    #[serde(rename = "false")]
    pub no: String,
    #[serde(rename = "true")]
    pub yes: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum Question {
    Noul {
        instructions: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        criteria: Option<NoulCriteria>,
    },
    Score {
        instructions: String,
        criteria: Vec<String>,
    },
    Choice {
        instructions: String,
        criteria: BTreeMap<String, String>,
    },
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum Answer {
    Noul {
        noul: f64,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        confidence: Option<f64>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        probabilities: Option<BTreeMap<String, f64>>,
    },
    Choice {
        choice: String,
        probabilities: BTreeMap<String, f64>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        confidence: Option<f64>,
    },
    Score {
        score: f64,
        legend: BTreeMap<String, String>,
        probabilities: BTreeMap<String, f64>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        confidence: Option<f64>,
    },
}

#[derive(Debug, Deserialize, Serialize)]
pub struct Usage {
    pub input_tokens: u64,
    pub output_tokens: u64,
}

#[derive(Debug, Deserialize, Serialize)]
pub struct SystemOneResponse {
    pub model: String,
    pub answers: BTreeMap<String, Answer>,
    pub usage: Usage,
}

#[derive(Debug)]
pub enum SystemOneError {
    Http(reqwest::Error),
    Api {
        code: Option<u16>,
        message: String,
        kind: String,
    },
}

impl std::fmt::Display for SystemOneError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            SystemOneError::Http(e) => write!(f, "systemone network error: {e}"),
            SystemOneError::Api {
                code,
                message,
                kind,
            } => write!(f, "systemone api error ({kind}, code {code:?}): {message}"),
        }
    }
}

impl std::error::Error for SystemOneError {}

impl From<reqwest::Error> for SystemOneError {
    fn from(err: reqwest::Error) -> Self {
        SystemOneError::Http(err)
    }
}

#[derive(Serialize)]
struct SystemOneRequest<'a> {
    model: &'a str,
    state: &'a serde_json::Value,
    questions: &'a BTreeMap<String, Question>,
}

#[derive(Deserialize)]
struct ApiErrorBody {
    error: ApiErrorDetail,
}

#[derive(Deserialize)]
struct ApiErrorDetail {
    #[serde(default)]
    code: Option<u16>,
    message: String,
    #[serde(rename = "type", default)]
    kind: String,
}

/// Sends one multi-question systemone request to the router.
///
/// # Errors
///
/// Returns `SystemOneError::Http` on transport/decode failure, or
/// `SystemOneError::Api` when the router answers with a non-success status.
pub async fn systemone(
    client: &reqwest::Client,
    port: u16,
    model: &str,
    state: &serde_json::Value,
    questions: &BTreeMap<String, Question>,
) -> Result<SystemOneResponse, SystemOneError> {
    let url = format!("http://127.0.0.1:{port}/v1/systemone");
    let body = SystemOneRequest {
        model,
        state,
        questions,
    };

    let resp = client
        .post(&url)
        .json(&body)
        .send()
        .await
        .map_err(SystemOneError::Http)?;

    let status = resp.status();
    if !status.is_success() {
        let text = resp.text().await.unwrap_or_default();
        if let Ok(parsed) = serde_json::from_str::<ApiErrorBody>(&text) {
            return Err(SystemOneError::Api {
                code: parsed.error.code,
                message: parsed.error.message,
                kind: parsed.error.kind,
            });
        }
        return Err(SystemOneError::Api {
            code: Some(status.as_u16()),
            message: text,
            kind: "http_error".to_string(),
        });
    }

    let parsed = resp
        .json::<SystemOneResponse>()
        .await
        .map_err(SystemOneError::Http)?;
    Ok(parsed)
}

#[cfg(test)]
mod tests {
    use super::*;

    const RESPONSE: &str = r#"{
        "model": "Laya-Q8_0",
        "answers": {
            "accurate": {"type": "noul", "noul": 0.7182748385383093},
            "label": {
                "type": "choice",
                "choice": "good",
                "probabilities": {"good": 0.7545011514883424, "bad": 0.24549884851165757},
                "confidence": 0.5090023029766848
            },
            "quality": {
                "type": "score",
                "score": 2.9265197099382654,
                "legend": {"0": "unusable", "1": "poor", "2": "fair", "3": "good", "4": "excellent"},
                "probabilities": {"0": 0.008626638046448651, "1": 0.011759708707967446, "2": 0.3168929977392211, "3": 0.3699086162735958, "4": 0.2928120392327671},
                "confidence": 0.45074635956060916
            }
        },
        "usage": {"input_tokens": 197, "output_tokens": 0}
    }"#;

    fn close(a: f64, b: f64) -> bool {
        (a - b).abs() < 1e-9
    }

    #[test]
    fn deserializes_real_response() {
        let resp: SystemOneResponse = serde_json::from_str(RESPONSE).unwrap();
        assert_eq!(resp.model, "Laya-Q8_0");
        assert_eq!(resp.usage.input_tokens, 197);
        assert_eq!(resp.usage.output_tokens, 0);

        match &resp.answers["accurate"] {
            Answer::Noul {
                noul,
                confidence,
                probabilities,
            } => {
                assert!(close(*noul, 0.718_274_838_538_309_3));
                assert!(confidence.is_none());
                assert!(probabilities.is_none());
            }
            other => panic!("expected noul, got {other:?}"),
        }
        match &resp.answers["label"] {
            Answer::Choice {
                choice,
                probabilities,
                ..
            } => {
                assert_eq!(choice, "good");
                assert!(close(probabilities["good"], 0.754_501_151_488_342_4));
                assert!(close(probabilities["bad"], 0.245_498_848_511_657_57));
            }
            other => panic!("expected choice, got {other:?}"),
        }
        match &resp.answers["quality"] {
            Answer::Score {
                score,
                legend,
                probabilities,
                ..
            } => {
                assert!(close(*score, 2.926_519_709_938_265_4));
                assert_eq!(legend["3"], "good");
                assert!(close(probabilities["3"], 0.369_908_616_273_595_8));
            }
            other => panic!("expected score, got {other:?}"),
        }
    }
    #[test]
    fn noul_tolerates_extra_fields() {
        let with_extras = r#"{
            "model": "Laya-Q8_0",
            "answers": {
                "accurate": {"type": "noul", "noul": 0.72, "confidence": 0.44,
                             "probabilities": {"false": 0.28, "true": 0.72}}
            },
            "usage": {"input_tokens": 10, "output_tokens": 0}
        }"#;
        let resp: SystemOneResponse = serde_json::from_str(with_extras).unwrap();
        match &resp.answers["accurate"] {
            Answer::Noul { noul, .. } => assert!(close(*noul, 0.72)),
            other => panic!("expected noul, got {other:?}"),
        }
    }

    #[test]
    fn serializes_questions_with_type_tag() {
        let mut questions = BTreeMap::new();
        questions.insert(
            "accurate".to_string(),
            Question::Noul {
                instructions: "Does the clue fit?".to_string(),
                criteria: None,
            },
        );
        questions.insert(
            "quality".to_string(),
            Question::Score {
                instructions: "Rate it.".to_string(),
                criteria: vec!["poor".to_string(), "good".to_string()],
            },
        );
        let state = serde_json::json!({"word": "BREAD"});
        let body = SystemOneRequest {
            model: "Laya-Q8_0",
            state: &state,
            questions: &questions,
        };
        let json = serde_json::to_value(&body).unwrap();
        assert_eq!(json["questions"]["accurate"]["type"], "noul");
        assert!(json["questions"]["accurate"].get("criteria").is_none());
        assert_eq!(json["questions"]["quality"]["type"], "score");
        assert_eq!(json["questions"]["quality"]["criteria"][0], "poor");
    }

    #[test]
    fn parses_api_error_body() {
        let body =
            r#"{"error":{"code":400,"message":"model not found","type":"invalid_request_error"}}"#;
        let parsed: ApiErrorBody = serde_json::from_str(body).unwrap();
        assert_eq!(parsed.error.code, Some(400));
        assert_eq!(parsed.error.kind, "invalid_request_error");
    }
}
