pub const LIVE_STATUS: &str = "ok";

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn liveness_value_is_stable() {
        assert_eq!(LIVE_STATUS, "ok");
    }
}
