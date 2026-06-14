use crate::config::Config;
use crate::parser::{CommitHeader, ConventionalParser, ParseError};
use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ValidationBypass {
    Disabled,
    MergeCommit,
    RevertCommit,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ValidationContext {
    Title,
    Commit,
}

impl ValidationContext {
    fn allows_special_commits(self) -> bool {
        matches!(self, Self::Commit)
    }
}

#[derive(Debug, Clone, PartialEq)]
pub enum ConfiguredValidation {
    Valid(CommitHeader),
    Bypassed(ValidationBypass),
    Invalid(Vec<ParseError>),
}

impl ConfiguredValidation {
    pub fn is_valid(&self) -> bool {
        matches!(self, Self::Valid(_) | Self::Bypassed(_))
    }

    pub fn errors(&self) -> Option<&[ParseError]> {
        match self {
            Self::Invalid(errors) => Some(errors),
            Self::Valid(_) | Self::Bypassed(_) => None,
        }
    }
}

pub fn validate_header_with_config(
    input: &str,
    config: &Config,
    context: ValidationContext,
) -> ConfiguredValidation {
    if let Some(bypass) = validation_bypass(config, input, context) {
        return ConfiguredValidation::Bypassed(bypass);
    }

    let parser = ConventionalParser::new(config.types.clone(), config.scopes.clone());
    match parser.parse(input).into_result() {
        Ok(header) => ConfiguredValidation::Valid(header),
        Err(errors) => ConfiguredValidation::Invalid(errors),
    }
}

fn validation_bypass(
    config: &Config,
    input: &str,
    context: ValidationContext,
) -> Option<ValidationBypass> {
    if !config.enabled {
        return Some(ValidationBypass::Disabled);
    }

    if !context.allows_special_commits() {
        return None;
    }

    if config.allow_merge_commits && is_merge_commit(input) {
        return Some(ValidationBypass::MergeCommit);
    }

    if config.allow_revert_commits && is_revert_commit(input) {
        return Some(ValidationBypass::RevertCommit);
    }

    None
}

fn header_line(input: &str) -> &str {
    input.lines().next().unwrap_or(input).trim_end()
}

pub fn is_merge_commit(input: &str) -> bool {
    header_line(input).starts_with("Merge ")
}

pub fn is_revert_commit(input: &str) -> bool {
    header_line(input).starts_with("Revert ")
}
