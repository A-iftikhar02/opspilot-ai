from typing import Any, Optional
from fastapi import status

class AppException(Exception):
    def __init__(
        self, 
        message: str, 
        status_code: int = status.HTTP_400_BAD_REQUEST,
        code: Optional[str] = None,
        details: Optional[Any] = None
    ):
        self.message = message
        self.status_code = status_code
        self.code = code
        self.details = details
        super().__init__(self.message)

class NotFoundException(AppException):
    def __init__(self, message: str, code: Optional[str] = "NOT_FOUND"):
        super().__init__(
            message=message, 
            status_code=status.HTTP_404_NOT_FOUND, 
            code=code
        )

class ValidationException(AppException):
    def __init__(self, message: str, details: Optional[Any] = None, code: Optional[str] = "VALIDATION_ERROR"):
        super().__init__(
            message=message, 
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, 
            code=code,
            details=details
        )
