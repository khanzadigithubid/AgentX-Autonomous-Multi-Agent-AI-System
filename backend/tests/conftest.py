"""Pytest configuration for async tests."""
import pytest


def pytest_configure(config):
    config.addinivalue_line("markers", "asyncio: mark test as async")


# Use asyncio event loop for all async tests
pytest_plugins = ("pytest_asyncio",)
