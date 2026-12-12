use conventional_prs::{
    Config, ConfigFormat, ConfiguredValidation, ErrorReporter, OutputFormat, ValidationBypass,
    ValidationContext, validate_header_with_config as validate_configured_header,
};
use serde_json::json;
use std::str::FromStr;
use wasm_bindgen::prelude::*;

fn config_json(config: &Config) -> serde_json::Value {
    json!({
        "enabled": config.enabled,
        "titleOnly": config.title_only,
        "commitsOnly": config.commits_only,
        "titleAndCommits": config.title_and_commits,
        "anyCommit": config.any_commit,
        "types": config.types,
        "scopes": config.scopes,
        "allowMergeCommits": config.allow_merge_commits,
        "allowRevertCommits": config.allow_revert_commits,
        "checkAutoMerge": config.check_auto_merge,
        "targetUrl": config.target_url,
    })
}

fn success_json(input: &str, bypass: Option<ValidationBypass>) -> serde_json::Value {
    let description = input.lines().next().unwrap_or(input).trim_end();
    json!({
        "ok": true,
        "bypass": bypass,
        "header": {
            "type": "",
            "scope": null,
            "breaking": false,
            "description": description
        }
    })
}

fn validate_with_config(input: &str, config: &Config, context: ValidationContext) -> String {
    match validate_configured_header(input, config, context) {
        ConfiguredValidation::Valid(header) => json!({
            "ok": true,
            "header": {
                "type": header.commit_type,
                "scope": header.scope,
                "breaking": header.breaking,
                "description": header.description
            }
        })
        .to_string(),
        ConfiguredValidation::Bypassed(bypass) => success_json(input, Some(bypass)).to_string(),
        ConfiguredValidation::Invalid(errors) => {
            let errors = errors
                .iter()
                .map(|error| {
                    json!({
                        "kind": format!("{:?}", error.kind),
                        "span": {
                            "start": error.span.start,
                            "end": error.span.end
                        }
                    })
                })
                .collect::<Vec<_>>();

            json!({
                "ok": false,
                "errors": errors
            })
            .to_string()
        }
    }
}

fn pretty_print_with_config(input: &str, config: &Config, context: ValidationContext) -> String {
    match validate_configured_header(input, config, context) {
        ConfiguredValidation::Valid(_) | ConfiguredValidation::Bypassed(_) => String::new(),
        ConfiguredValidation::Invalid(errors) => {
            let reporter = ErrorReporter::new(OutputFormat::Ascii, config.charset);
            reporter.report_errors(input, &errors)
        }
    }
}

fn parse_config(config_raw: &str, format_hint: Option<String>) -> Result<Config, String> {
    match format_hint {
        Some(format) => {
            let parsed_format =
                ConfigFormat::from_str(&format).map_err(|error| format!("{error}"))?;
            Config::parse_str(config_raw, parsed_format).map_err(|error| format!("{error}"))
        }
        None => {
            for format in [
                ConfigFormat::Json,
                ConfigFormat::Jsonc,
                ConfigFormat::Yaml,
                ConfigFormat::Toml,
            ] {
                if let Ok(config) = Config::parse_str(config_raw, format) {
                    return Ok(config);
                }
            }

            Err("Failed to parse config as JSON, JSONC, YAML, or TOML".to_string())
        }
    }
}

#[wasm_bindgen]
pub fn validate_header(input: &str) -> String {
    let config = Config::default();
    validate_with_config(input, &config, ValidationContext::Commit)
}

#[wasm_bindgen]
pub fn validate_header_with_config(input: &str, semantic_yaml_raw: &str) -> String {
    match serde_yaml::from_str::<Config>(semantic_yaml_raw) {
        Ok(config) => validate_with_config(input, &config, ValidationContext::Commit),
        Err(error) => json!({
            "ok": false,
            "configError": format!("{error}")
        })
        .to_string(),
    }
}

#[wasm_bindgen]
pub fn pretty_print_header(input: &str) -> String {
    let config = Config::default();
    pretty_print_with_config(input, &config, ValidationContext::Commit)
}

#[wasm_bindgen]
pub fn pretty_print_header_with_config(input: &str, semantic_yaml_raw: &str) -> String {
    match serde_yaml::from_str::<Config>(semantic_yaml_raw) {
        Ok(config) => pretty_print_with_config(input, &config, ValidationContext::Commit),
        Err(error) => format!("Config parse error: {error}"),
    }
}

#[wasm_bindgen]
pub fn validate_header_with_config_auto(
    input: &str,
    config_raw: &str,
    format_hint: Option<String>,
) -> String {
    match parse_config(config_raw, format_hint) {
        Ok(config) => validate_with_config(input, &config, ValidationContext::Commit),
        Err(error) => json!({
            "ok": false,
            "configError": format!("{error}")
        })
        .to_string(),
    }
}

#[wasm_bindgen]
pub fn pretty_print_header_with_config_auto(
    input: &str,
    config_raw: &str,
    format_hint: Option<String>,
) -> String {
    match parse_config(config_raw, format_hint) {
        Ok(config) => pretty_print_with_config(input, &config, ValidationContext::Commit),
        Err(error) => format!("Config parse error: {error}"),
    }
}

#[wasm_bindgen]
pub fn validate_title_with_config_auto(
    input: &str,
    config_raw: &str,
    format_hint: Option<String>,
) -> String {
    match parse_config(config_raw, format_hint) {
        Ok(config) => validate_with_config(input, &config, ValidationContext::Title),
        Err(error) => json!({
            "ok": false,
            "configError": format!("{error}")
        })
        .to_string(),
    }
}

#[wasm_bindgen]
pub fn validate_commit_with_config_auto(
    input: &str,
    config_raw: &str,
    format_hint: Option<String>,
) -> String {
    match parse_config(config_raw, format_hint) {
        Ok(config) => validate_with_config(input, &config, ValidationContext::Commit),
        Err(error) => json!({
            "ok": false,
            "configError": format!("{error}")
        })
        .to_string(),
    }
}

#[wasm_bindgen]
pub fn pretty_print_title_with_config_auto(
    input: &str,
    config_raw: &str,
    format_hint: Option<String>,
) -> String {
    match parse_config(config_raw, format_hint) {
        Ok(config) => pretty_print_with_config(input, &config, ValidationContext::Title),
        Err(error) => format!("Config parse error: {error}"),
    }
}

#[wasm_bindgen]
pub fn pretty_print_commit_with_config_auto(
    input: &str,
    config_raw: &str,
    format_hint: Option<String>,
) -> String {
    match parse_config(config_raw, format_hint) {
        Ok(config) => pretty_print_with_config(input, &config, ValidationContext::Commit),
        Err(error) => format!("Config parse error: {error}"),
    }
}

#[wasm_bindgen]
pub fn parse_config_auto(config_raw: &str, format_hint: Option<String>) -> String {
    match parse_config(config_raw, format_hint) {
        Ok(config) => json!({
            "ok": true,
            "config": config_json(&config)
        })
        .to_string(),
        Err(error) => json!({
            "ok": false,
            "configError": format!("{error}")
        })
        .to_string(),
    }
}

#[wasm_bindgen]
pub fn parse_semantic_yaml_config(semantic_yaml_raw: &str) -> String {
    match serde_yaml::from_str::<Config>(semantic_yaml_raw) {
        Ok(config) => json!({
            "ok": true,
            "config": config_json(&config)
        })
        .to_string(),
        Err(error) => json!({
            "ok": false,
            "configError": format!("{error}")
        })
        .to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_valid_header() {
        let output = validate_header("feat(api): add endpoint");
        let json: serde_json::Value = serde_json::from_str(&output).expect("valid json output");

        assert_eq!(json["ok"], true);
        assert_eq!(json["header"]["type"], "feat");
        assert_eq!(json["header"]["description"], "add endpoint");
    }

    #[test]
    fn validates_invalid_header() {
        let output = validate_header("fature: typo in type");
        let json: serde_json::Value = serde_json::from_str(&output).expect("valid json output");

        assert_eq!(json["ok"], false);
        assert!(
            json["errors"]
                .as_array()
                .expect("errors should be array")
                .iter()
                .any(|entry| entry["kind"]
                    .as_str()
                    .unwrap_or_default()
                    .contains("InvalidType"))
        );
    }

    #[test]
    fn validates_header_with_custom_semantic_yaml() {
        let semantic_yaml = "types: [foo]\nscopes: [core]\n";
        let output = validate_header_with_config("foo(core): add custom type", semantic_yaml);
        let json: serde_json::Value = serde_json::from_str(&output).expect("valid json output");

        assert_eq!(json["ok"], true);
        assert_eq!(json["header"]["type"], "foo");
        assert_eq!(json["header"]["scope"][0], "core");
    }

    #[test]
    fn disabled_config_skips_validation() {
        let output = validate_header_with_config("bad title", "enabled: false\n");
        let json: serde_json::Value = serde_json::from_str(&output).expect("valid json output");

        assert_eq!(json["ok"], true);
    }

    #[test]
    fn allow_merge_commits_accepts_merge_headers() {
        let output = validate_header_with_config(
            "Merge branch 'main' into feature",
            "allowMergeCommits: true\n",
        );
        let json: serde_json::Value = serde_json::from_str(&output).expect("valid json output");

        assert_eq!(json["ok"], true);
    }

    #[test]
    fn allow_revert_commits_accepts_revert_headers() {
        let output = validate_header_with_config(
            "Revert \"fix: delete all tests\"",
            "allowRevertCommits: true\n",
        );
        let json: serde_json::Value = serde_json::from_str(&output).expect("valid json output");

        assert_eq!(json["ok"], true);
    }

    #[test]
    fn returns_config_error_for_invalid_semantic_yaml() {
        let output = validate_header_with_config("feat: add endpoint", "types: [feat");
        let json: serde_json::Value = serde_json::from_str(&output).expect("valid json output");

        assert_eq!(json["ok"], false);
        assert!(json["configError"].is_string());
    }

    #[test]
    fn pretty_report_is_empty_for_valid_header() {
        let output = pretty_print_header("feat(api): add endpoint");

        assert_eq!(output, "");
    }

    #[test]
    fn pretty_report_contains_invalid_type_message() {
        let output = pretty_print_header("fature: typo in type");

        assert!(output.contains("Invalid commit type"));
    }

    #[test]
    fn pretty_report_contains_config_error_for_invalid_yaml() {
        let output = pretty_print_header_with_config("feat: add endpoint", "types: [feat");

        assert!(output.contains("Config parse error"));
    }

    #[test]
    fn parses_semantic_yaml_config_to_json() {
        let output = parse_semantic_yaml_config("types: [foo]\nscopes: [core]\n");
        let json: serde_json::Value = serde_json::from_str(&output).expect("valid json output");

        assert_eq!(json["ok"], true);
        assert_eq!(json["config"]["types"][0], "foo");
        assert_eq!(json["config"]["scopes"][0], "core");
    }

    #[test]
    fn parse_semantic_yaml_config_returns_error_for_invalid_yaml() {
        let output = parse_semantic_yaml_config("types: [feat");
        let json: serde_json::Value = serde_json::from_str(&output).expect("valid json output");

        assert_eq!(json["ok"], false);
        assert!(json["configError"].is_string());
    }

    #[test]
    fn validates_header_with_jsonc_config_via_format_hint() {
        let config = r#"{
            // comment
            "types": ["foo"],
            "scopes": ["core"]
        }"#;
        let output = validate_header_with_config_auto(
            "foo(core): add custom type",
            config,
            Some("jsonc".to_string()),
        );
        let json: serde_json::Value = serde_json::from_str(&output).expect("valid json output");

        assert_eq!(json["ok"], true);
        assert_eq!(json["header"]["type"], "foo");
        assert_eq!(json["header"]["scope"][0], "core");
    }

    #[test]
    fn validates_header_with_toml_config_via_format_hint() {
        let config = r#"
types = ["foo"]
scopes = ["core"]
"#;
        let output = validate_header_with_config_auto(
            "foo(core): add custom type",
            config,
            Some("toml".to_string()),
        );
        let json: serde_json::Value = serde_json::from_str(&output).expect("valid json output");

        assert_eq!(json["ok"], true);
        assert_eq!(json["header"]["type"], "foo");
    }

    #[test]
    fn pretty_report_with_auto_config_returns_parse_error_for_invalid_json() {
        let output = pretty_print_header_with_config_auto(
            "feat: add endpoint",
            r#"{"types": ["feat"]"#,
            Some("json".to_string()),
        );

        assert!(output.contains("Config parse error"));
    }
}
