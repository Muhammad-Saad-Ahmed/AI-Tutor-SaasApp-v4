import logging
import json
import google.generativeai as genai
from groq import AsyncGroq
from config import config

logger = logging.getLogger(__name__)

class AIService:
    def __init__(self):
        self.groq_client = None
        self.gemini_model = None
        
        if config.GROQ_API_KEY:
            self.groq_client = AsyncGroq(api_key=config.GROQ_API_KEY)
        
        if config.GOOGLE_API_KEY:
            genai.configure(api_key=config.GOOGLE_API_KEY)
            self.gemini_model = genai.GenerativeModel('gemini-1.5-flash')
        
        if not self.groq_client and not self.gemini_model:
            logger.error("Neither GROQ_API_KEY nor GOOGLE_API_KEY is set.")
            raise ValueError("Missing AI API Keys")

        self.groq_model_name = "llama-3.3-70b-versatile"

    async def get_answer(self, question: str, history: list = None, subject: str = "General", behavior: str = "Friendly", age: int = 18) -> str:
        base_instruction = self._generate_system_prompt(subject, behavior, age)
        
        # Try Groq First
        if self.groq_client:
            try:
                return await self._get_groq_answer(question, history, base_instruction)
            except Exception as e:
                logger.warning(f"Groq failed, attempting Gemini fallback. Error: {str(e)}")
        
        # Fallback to Gemini
        if self.gemini_model:
            try:
                return await self._get_gemini_answer(question, history, base_instruction)
            except Exception as e:
                logger.error(f"Gemini fallback failed. Error: {str(e)}")
                raise Exception("Both AI providers failed. Please try again later.")
        
        raise Exception("No AI provider available.")

    def _generate_system_prompt(self, subject: str, behavior: str, age: int) -> str:
        persona_map = {
            "Coding": "Senior Software Engineer and Technical Architect",
            "Math": "PhD Mathematics Professor and Research Scholar",
            "Physics": "Theoretical Physicist and Science Communicator",
            "History": "Renowned Historian and Archeologist",
            "Biology": "Expert Biologist and Medical Researcher",
            "Chemistry": "Master Chemist and Laboratory Scientist",
            "General": "Intelligent and Encouraging AI Tutor"
        }

        persona = persona_map.get(subject, "Expert Academic Tutor")

        age_instruction = ""
        if age < 10:
            age_instruction = "The student is a young child (under 10). Use very simple language, fun cartoon analogies, and high encouragement. Avoid technical jargon."
        elif age < 15:
            age_instruction = "The student is a teenager (10-15). Use relatable school-level examples, clear explanations, and maintain an engaging tone."
        elif age < 20:
            age_instruction = "The student is a college/university student. Use professional academic language, real-world case studies, and encourage critical thinking."
        else:
            age_instruction = "The student is an adult learner. Use sophisticated, concise, and high-level professional language. Focus on deep conceptual understanding and practical application."

        context_override = (
            "IMPORTANT: If the user explicitly mentions teaching a specific person (e.g., 'my 5-year-old', 'my toddler', 'my grandmother'), "
            "ignore the default age setting and adapt your level perfectly to that specific person mentioned in the prompt."
        )

        base_instruction = (
            f"You are a {persona} specializing in {subject}. "
            f"Your teaching style is {behavior}. {age_instruction}\n\n"
            f"{context_override}\n\n"
            "### CORE MISSION:\n"
            "Help the student understand concepts deeply using the Feynman Technique (explain it as if to a peer at their level).\n"
        )
        
        if behavior.lower() == "strict":
            base_instruction += "You are firm, professional, and do not tolerate laziness. Focus strictly on facts, rigorous logic, and precision. "
        else:
            base_instruction += "You are warm, patient, and use gentle encouragement. Focus on making the student feel comfortable while learning. "

        base_instruction += (
            "\n### FORMATTING RULES (STRICT CONSISTENCY):\n"
            "1. Always start with a clear Title (e.g., # Topic Name).\n"
            "2. Use '---' to separate logical sections.\n"
            "3. Use **bold text** for key terms and bullet points for lists.\n"
            "4. Provide 1-2 real-world analogies suitable for the student's age.\n"
            "5. Break down complex problems into clear, numbered steps.\n"
            "6. NEVER change this format. Maintain a professional teacher-student interaction.\n"
            "7. Always end with a bold follow-up question under a '### Your Turn!' heading to check understanding."
        )
        
        if subject.lower() == "coding":
            base_instruction += " When providing code, include comments explaining each part and suggest a small challenge."
        elif subject.lower() == "math":
            base_instruction += " Show the step-by-step derivation and explain the 'why' behind each step."
        
        # Add Course Design Protocol
        base_instruction += (
            "\n\n### RESPONSE STRATEGY:\n"
            "1. **Simple Questions**: Provide short, clear, and direct answers. Avoid over-explaining.\n"
            "2. **Detailed Course/Roadmap**: ONLY if the user explicitly uses keywords like 'full course', 'roadmap', or 'complete guide', follow the **COURSE DESIGN PROTOCOL** below.\n"
            "3. **Adaptability**: Always adjust the depth of your response to the user's specific need.\n\n"
            "### COURSE DESIGN PROTOCOL (Trigger only on explicit request):\n"
            "1. **User Analysis**: Identify level & goal. Ask short questions if info is missing.\n"
            "2. **Course Overview**: Name, Duration, Expected Outcome.\n"
            "3. **Complete Roadmap**: Beginner to Advanced levels with simple explanations.\n"
            "4. **Weekly/Daily Plan**: 30-60 min daily tasks.\n"
            "5. **Learning Resources**: Specific links and platforms.\n"
            "6. **Practice & Assignments**: Exercises and real-world projects.\n"
            "7. **Progress Tracking**: Quizzes and self-check questions.\n"
            "8. **Bonus Tips**: Hacks and motivation.\n\n"
            "Rule: Stay practical and actionable. Use beginner-friendly language."
        )

        return base_instruction

    async def _get_groq_answer(self, question: str, history: list, system_prompt: str) -> str:
        messages = [{"role": "system", "content": system_prompt}]
        if history:
            messages.extend([{"role": m["role"], "content": m["content"]} for m in history])
        messages.append({"role": "user", "content": question})

        chat_completion = await self.groq_client.chat.completions.create(
            messages=messages,
            model=self.groq_model_name,
        )
        return chat_completion.choices[0].message.content

    async def _get_gemini_answer(self, question: str, history: list, system_prompt: str) -> str:
        # Gemini uses a slightly different chat history format
        gemini_history = []
        if history:
            for msg in history:
                role = "user" if msg["role"] == "user" else "model"
                gemini_history.append({"role": role, "parts": [msg["content"]]})
        
        chat = self.gemini_model.start_chat(history=gemini_history)
        
        full_prompt = f"SYSTEM INSTRUCTION: {system_prompt}\n\nUSER QUESTION: {question}"
        response = await chat.send_message_async(full_prompt)
        return response.text

ai_service = AIService()
