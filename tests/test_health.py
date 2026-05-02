def test_health_check(client):
    """Test standardized health check endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert "app" in data
    assert "version" in data
    assert "environment" in data

def test_root_endpoint(client):
    """Test the base root endpoint for API discoverability info."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "Welcome" in data["message"]
    assert "docs" in data
    assert "health" in data
    assert data["health"] == "/health"
