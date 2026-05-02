from app.db.session import SessionLocal
from app.services.document_service import DocumentService
from app.schemas.document import DocumentCreate

def seed_docs():
    db = SessionLocal()
    docs = [
        DocumentCreate(
            title="Password Reset Policy",
            source_type="policy",
            raw_text="To reset your password, visit the SSO portal. If you lose access to your MFA device, contact the IT helpdesk at +1-800-OPS-HELP. Password changes are required every 90 days."
        ),
        DocumentCreate(
            title="Server Maintenance FAQ",
            source_type="technical_ref",
            raw_text="Scheduled maintenance occurs every Sunday at 02:00 UTC. During this time, the production dashboard might be unavailable for up to 15 minutes. Emergency patches are applied as needed."
        ),
        DocumentCreate(
            title="Company Holiday Schedule 2024",
            source_type="hr_policy",
            raw_text="The company will be closed on New Year's Day, Memorial Day, Independence Day, Labor Day, Thanksgiving (Thursday and Friday), and Christmas. Remote employees follow their local state holidays."
        )
    ]
    
    for doc in docs:
        DocumentService.ingest_document(db, doc)
    db.close()
    print("Seeded baseline documents for evaluation.")

if __name__ == "__main__":
    seed_docs()
