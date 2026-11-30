use std::{env, error::Error, net::SocketAddr, time::Duration};

use axum::{Json, Router, extract::State, http::StatusCode, routing::get};
use serde::Serialize;
use sqlx::{PgPool, postgres::PgPoolOptions};
use tokio::net::TcpListener;
use tower_http::services::ServeDir;

#[derive(Serialize)]
struct Health {
    status: &'static str,
}

async fn live() -> Json<Health> {
    Json(Health {
        status: product_core::LIVE_STATUS,
    })
}

async fn ready(State(pool): State<Option<PgPool>>) -> StatusCode {
    let Some(pool) = pool else {
        return StatusCode::SERVICE_UNAVAILABLE;
    };
    match sqlx::query_scalar::<_, i32>("SELECT 1")
        .fetch_one(&pool)
        .await
    {
        Ok(1) => StatusCode::NO_CONTENT,
        _ => StatusCode::SERVICE_UNAVAILABLE,
    }
}

fn app(pool: Option<PgPool>) -> Router {
    let api = Router::new()
        .route("/health", get(live))
        .route("/ready", get(ready))
        .fallback(|| async { StatusCode::NOT_FOUND })
        .with_state(pool);
    Router::new().nest("/api", api)
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let address: SocketAddr = env::var("API_ADDR")
        .unwrap_or_else(|_| "127.0.0.1:3000".into())
        .parse()?;
    let pool = match env::var("DATABASE_URL") {
        Ok(url) => Some(
            PgPoolOptions::new()
                .max_connections(5)
                .acquire_timeout(Duration::from_secs(3))
                .connect_lazy(&url)?,
        ),
        Err(env::VarError::NotPresent) => None,
        Err(error) => return Err(error.into()),
    };
    let mut router = app(pool);
    if let Some(directory) = env::var_os("WEB_DIST") {
        router = router.fallback_service(ServeDir::new(directory));
    }
    let listener = TcpListener::bind(address).await?;
    eprintln!("Listening on {}", listener.local_addr()?);
    axum::serve(listener, router).await?;
    Ok(())
}
