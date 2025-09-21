import React, { useState, useEffect, useRef } from 'react';
import { MalteseProfile } from '../types';
import { createVetChat } from '../services/geminiService';
import { Chat } from '@google/genai';
import { PaperAirplaneIcon, DogIcon } from './icons';

interface VetQAProps {
  profile: MalteseProfile;
}

interface Message {
  role: 'user' | 'model';
  text: string;
}

const VetQA: React.FC<VetQAProps> = ({ profile }) => {
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initChat = () => {
      const newChat = createVetChat(profile);
      setChat(newChat);
    };
    initChat();
  }, [profile]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !chat || isLoading) return;

    const userMessage: Message = { role: 'user', text: inputValue };
    setMessages(prev => [...prev, userMessage]);
    const currentInput = inputValue;
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await chat.sendMessage({ message: currentInput });
      const modelMessage: Message = { role: 'model', text: response.text };
      setMessages(prev => [...prev, modelMessage]);
    } catch (error) {
      console.error("Failed to send message:", error);
      const errorMessage: Message = { role: 'model', text: '죄송합니다, 답변을 생성하는 중에 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-grow h-full">
      <div className="flex-grow overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && !isLoading && (
            <div className="text-center p-8">
                <DogIcon className="w-16 h-16 mx-auto text-rose-400"/>
                <h1 className="text-xl font-bold mt-4 text-gray-800">AI 수의사 '닥터 말티'</h1>
                <p className="text-gray-600 mt-2">
                    안녕하세요! {profile.name}에 대해 궁금한 점이 있으신가요? <br/> 무엇이든 물어보세요.
                </p>
            </div>
        )}
      
        {messages.map((msg, index) => (
          <div key={index} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'model' && (
              <div className="w-8 h-8 rounded-full bg-rose-500 flex items-center justify-center flex-shrink-0">
                <DogIcon className="w-5 h-5 text-white" />
              </div>
            )}
            <div
              className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-3 rounded-2xl ${
                msg.role === 'user'
                  ? 'bg-rose-500 text-white rounded-br-lg'
                  : 'bg-gray-200 text-gray-800 rounded-bl-lg'
              }`}
            >
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</p>
            </div>
          </div>
        ))}
        {isLoading && (
            <div className="flex items-end gap-2 justify-start">
                 <div className="w-8 h-8 rounded-full bg-rose-500 flex items-center justify-center flex-shrink-0">
                    <DogIcon className="w-5 h-5 text-white" />
                </div>
                <div className="ml-2 bg-gray-200 text-gray-800 rounded-2xl rounded-bl-lg px-4 py-3">
                    <div className="flex items-center space-x-1.5">
                        <span className="w-2 h-2 bg-rose-400 rounded-full animate-pulse"></span>
                        <span className="w-2 h-2 bg-rose-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></span>
                        <span className="w-2 h-2 bg-rose-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></span>
                    </div>
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white border-t border-gray-200 mt-auto">
        <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={`${profile.name}에게 무엇이 궁금하세요?`}
            className="flex-grow px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-rose-400"
            disabled={isLoading}
            aria-label="Chat input"
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className="bg-rose-500 text-white rounded-full p-3 hover:bg-rose-600 disabled:bg-rose-300 disabled:cursor-not-allowed transition-colors flex-shrink-0"
            aria-label="Send message"
          >
            <PaperAirplaneIcon className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default VetQA;
