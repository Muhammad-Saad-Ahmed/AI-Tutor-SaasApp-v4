from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
import json
import logging
import models
import auth
from database import get_db
from services.ai_service import ai_service

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Tutor AI"])

@router.get("/ask")
async def ask_question(
    request: Request, 
    q: str, 
    subject: str = None,
    learning_mode_age: int = None, # Optional override for child mode
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if not q or len(q.strip()) == 0:
        raise HTTPException(status_code=400, detail="Question cannot be empty")
    
    if len(q) > 500:
        raise HTTPException(status_code=400, detail="Question too long. Please keep it under 500 characters.")

    q = q.replace("<script>", "").replace("</script>", "").strip()

    subscription = db.query(models.Subscription).filter(models.Subscription.user_id == current_user.id).first()
    is_pro = (subscription and subscription.plan_type == "pro") or current_user.is_admin

    usage = db.query(models.Usage).filter(
        models.Usage.user_id == current_user.id,
        models.Usage.feature_name == "ai_chat"
    ).first()

    if not is_pro:
        if usage.count >= usage.limit:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, 
                detail="Daily usage limit reached. Please upgrade to Pro for $25/month for unlimited access."
            )

    active_subject = subject or current_user.preferred_subject
    active_behavior = current_user.tutor_behavior
    effective_age = learning_mode_age if learning_mode_age is not None else current_user.age

    history_records = db.query(models.ChatMessage).filter(
        models.ChatMessage.user_id == current_user.id
    ).order_by(models.ChatMessage.created_at.desc()).limit(5).all()
    
    history = [{"role": msg.role, "content": msg.content} for msg in reversed(history_records)]

    try:
        answer = await ai_service.get_answer(
            q, 
            history=history, 
            subject=active_subject,
            behavior=active_behavior,
            age=effective_age
        )
        
        # Save to Chat History
        user_msg = models.ChatMessage(user_id=current_user.id, role="user", content=q)
        ai_msg = models.ChatMessage(user_id=current_user.id, role="assistant", content=answer)
        db.add(user_msg)
        db.add(ai_msg)

        # Log Usage in UsageLog
        new_log = models.UsageLog(
            user_id=current_user.id,
            feature_name="ai_chat",
            metadata_json=json.dumps({"length": len(q), "subject": active_subject})
        )
        db.add(new_log)

        usage.count += 1
        db.commit()

        return {
            "question": q,
            "answer": answer,
            "usage": "Unlimited" if is_pro else f"{usage.count}/{usage.limit}",
            "plan": "Pro" if is_pro else "Free"
        }
    except Exception as e:
        if "GOOGLE_QUOTA_EXCEEDED" in str(e):
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS, 
                detail="AI service is currently busy. Please try again in 30 seconds."
            )
        logger.error(f"AI Service error for {current_user.email}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")
