from fastapi import APIRouter, WebSocket
from langchain_ollama import ChatOllama
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

router = APIRouter(prefix="/chat", tags=["chat"])

llm = ChatOllama(model="llama3", temperature=0.7)
template = """You are a friendly and helpful assistant..."""
prompt = ChatPromptTemplate.from_template(template)
chain = prompt | llm | StrOutputParser()

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    conversation_history = []
    
    try:
        while True:
            user_message = await websocket.receive_text()
            conversation_history.append({"role": "user", "content": user_message})
            
            full_response = ""
            async for chunk in chain.astream({"conversation": conversation_history}):
                full_response += chunk
                await websocket.send_text(chunk)
            
            conversation_history.append({"role": "assistant", "content": full_response})
    except:
        pass