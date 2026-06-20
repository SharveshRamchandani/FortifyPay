"""
Structured JSON Logging Module.
Enables unified telemetry output for Fluentd log ingestion.
"""

import json
import logging
from datetime import datetime, timezone
from typing import Any, Dict


class JSONFormatter(logging.Formatter):
    """
    Custom logging formatter that outputs JSON records for log shippers (e.g., Fluentd).
    """

    def __init__(self, service_name: str) -> None:
        """
        Initializes the formatter with service metadata.
        
        Args:
            service_name: The name of the microservice producing logs.
        """
        super().__init__()
        self.service_name = service_name

    def format(self, record: logging.LogRecord) -> str:
        """
        Serializes a log record into a structured JSON string.
        
        Args:
            record: The logging event record.
            
        Returns:
            JSON-formatted string representation of the record.
        """
        log_data: Dict[str, Any] = {
            "timestamp": datetime.fromtimestamp(record.created, timezone.utc).isoformat(),
            "level": record.levelname,
            "message": record.getMessage(),
            "service": self.service_name,
            "logger": record.name,
            "filename": record.pathname,
            "line_number": record.lineno,
        }

        # Format and append stack trace or error info if present
        if record.exc_info:
            log_data["exception"] = self.formatException(record.exc_info)

        # Extract context-specific parameters passed in standard logging extra dict
        # Filter out system and framework-specific internal logger keys
        standard_attrs = {
            "args", "asctime", "created", "exc_info", "exc_text", "filename",
            "funcName", "levelname", "levelno", "lineno", "module",
            "msecs", "message", "msg", "name", "pathname", "process",
            "processName", "relativeCreated", "stack_info", "thread", "threadName"
        }
        
        extra_data = {k: v for k, v in record.__dict__.items() if k not in standard_attrs}
        if extra_data:
            log_data.update(extra_data)

        return json.dumps(log_data)


def get_structured_logger(service_name: str, level: str = "INFO") -> logging.Logger:
    """
    Initializes and returns a structured JSON logger for the microservice.
    
    Args:
        service_name: Name of the microservice to register.
        level: Minimum log level to capture (default: "INFO").
        
    Returns:
        Configured logging.Logger instance.
    """
    logger = logging.getLogger(service_name)
    logger.setLevel(level)

    # Prevent appending multiple stream handlers on re-initializations
    if not logger.handlers:
        handler = logging.StreamHandler()
        formatter = JSONFormatter(service_name)
        handler.setFormatter(formatter)
        logger.addHandler(handler)

    return logger
