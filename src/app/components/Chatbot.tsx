'use client';

import { useState, useRef, useEffect } from 'react';

// =============================================================================
// TYPES ET INTERFACES
// =============================================================================

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  language?: string;
}

interface ChatSession {
  id: string;
  title: string;
  timestamp: Date;
  messages: Message[];
  language?: string;
}

// =============================================================================
// FONCTIONS UTILITAIRES
// =============================================================================

/**
 * Génère un ID unique pour les messages
 */
const generateMessageId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Détecte la langue du message
 */
const detectLanguage = (text: string): string => {
  // Détection basique basée sur des caractères spécifiques
  if (/[\u4e00-\u9fff]/.test(text)) return 'chinese';
  if (/[\u3040-\u309f\u30a0-\u30ff]/.test(text)) return 'japanese';
  if (/[\uac00-\ud7af]/.test(text)) return 'korean';
  if (/[\u0600-\u06ff]/.test(text)) return 'arabic';
  if (/[\u0400-\u04ff]/.test(text)) return 'russian';
  if (/[\u0900-\u097f]/.test(text)) return 'hindi';
  
  // Détection basée sur des mots communs
  const englishWords = ['the', 'and', 'is', 'in', 'to', 'of'];
  const frenchWords = ['le', 'la', 'les', 'et', 'est', 'dans'];
  const spanishWords = ['el', 'la', 'y', 'es', 'en', 'de'];
  const germanWords = ['der', 'die', 'das', 'und', 'ist', 'in'];
  const italianWords = ['il', 'la', 'e', 'è', 'in', 'di'];
  const portugueseWords = ['o', 'a', 'e', 'é', 'em', 'de'];
  const greekWords = ['και', 'το', 'της', 'που', 'να', 'στο'];
  
  const lowerText = text.toLowerCase();
  
  if (englishWords.some(word => lowerText.includes(word))) return 'english';
  if (frenchWords.some(word => lowerText.includes(word))) return 'french';
  if (spanishWords.some(word => lowerText.includes(word))) return 'spanish';
  if (germanWords.some(word => lowerText.includes(word))) return 'german';
  if (italianWords.some(word => lowerText.includes(word))) return 'italian';
  if (portugueseWords.some(word => lowerText.includes(word))) return 'portuguese';
  if (greekWords.some(word => lowerText.includes(word))) return 'greek';
  
  return 'auto'; // Détection automatique par l'API
};

/**
 * Génère un titre automatique basé sur le premier message
 */
const generateSessionTitle = (firstMessage: string): string => {
  const words = firstMessage.split(' ').slice(0, 5);
  return words.join(' ') + (words.length === 5 ? '...' : '');
};

/**
 * Formate la date pour l'affichage
 */
const formatDate = (date: Date): string => {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (date.toDateString() === today.toDateString()) {
    return 'Today';
  } else if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  } else {
    return date.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short'
    });
  }
};

/**
 * Retourne l'icône appropriée pour une session
 */
const getSessionIcon = (session: ChatSession) => {
  if (session.messages.length === 0) return '💭';
  
  const lastMessage = session.messages[session.messages.length - 1];
  if (lastMessage.role === 'user') return '👤';
  if (lastMessage.content.includes('Error') || lastMessage.content.includes('Erreur')) return '❌';
  
  // Icônes basées sur la langue détectée
  const languageIcons: {[key: string]: string} = {
    'english': '🇺🇸',
    'french': '🇫🇷',
    'spanish': '🇪🇸',
    'german': '🇩🇪',
    'italian': '🇮🇹',
    'portuguese': '🇵🇹',
    'chinese': '🇨🇳',
    'japanese': '🇯🇵',
    'korean': '🇰🇷',
    'arabic': '🇸🇦',
    'russian': '🇷🇺',
    'hindi': '🇮🇳',
    'greek': '🇬🇷'
  };
  
  return languageIcons[session.language || 'auto'] || '🤖';
};

// =============================================================================
// COMPOSANT PRINCIPAL CHATBOT
// =============================================================================

export default function Chatbot() {
  // ===========================================================================
  // ÉTATS ET RÉFÉRENCES
  // ===========================================================================
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<string>('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ===========================================================================
  // EFFETS ET HOOKS
  // ===========================================================================

  /**
   * Chargement initial des sessions depuis le localStorage
   */
  useEffect(() => {
    const savedSessions = localStorage.getItem('chatSessions');
    if (savedSessions) {
      try {
        const sessions: ChatSession[] = JSON.parse(savedSessions).map((session: any) => ({
          ...session,
          timestamp: new Date(session.timestamp),
          messages: session.messages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          }))
        }));
        
        setChatSessions(sessions);
        if (sessions.length > 0) {
          setActiveSession(sessions[0].id);
        }
      } catch (error) {
        console.error('Error loading sessions:', error);
        createNewSession();
      }
    } else {
      createNewSession();
    }
  }, []);

  /**
   * Sauvegarde automatique des sessions
   */
  useEffect(() => {
    if (chatSessions.length > 0) {
      localStorage.setItem('chatSessions', JSON.stringify(chatSessions));
    }
  }, [chatSessions]);

  /**
   * Génération automatique du titre de session
   */
  useEffect(() => {
    const session = chatSessions.find(s => s.id === activeSession);
    if (session && session.messages.length === 1 && session.title === 'New conversation') {
      const firstMessage = session.messages[0].content;
      const newTitle = generateSessionTitle(firstMessage);
      
      setChatSessions(prev => prev.map(s => 
        s.id === activeSession 
          ? { ...s, title: newTitle }
          : s
      ));
    }
  }, [chatSessions, activeSession]);

  /**
   * Scroll automatique vers le bas
   */
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  /**
   * Synchronisation des messages avec la session active
   */
  useEffect(() => {
    const session = chatSessions.find(s => s.id === activeSession);
    if (session) {
      setMessages(session.messages);
    } else {
      setMessages([]);
    }
  }, [activeSession, chatSessions]);

  // ===========================================================================
  // GESTION DES SESSIONS
  // ===========================================================================

  /**
   * Crée une nouvelle session de chat
   */
  const createNewSession = (): string => {
    const newSession: ChatSession = {
      id: generateMessageId(),
      title: 'New conversation',
      timestamp: new Date(),
      messages: []
    };
    setChatSessions(prev => [newSession, ...prev]);
    return newSession.id;
  };

  /**
   * Crée un nouveau chat et l'active
   */
  const createNewChat = () => {
    const newSessionId = createNewSession();
    setActiveSession(newSessionId);
    setSidebarOpen(false);
  };

  /**
   * Supprime une session de chat
   */
  const deleteSession = (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    setChatSessions(prev => {
      const filtered = prev.filter(s => s.id !== sessionId);
      
      if (sessionId === activeSession) {
        if (filtered.length > 0) {
          setActiveSession(filtered[0].id);
        } else {
          const newSessionId = createNewSession();
          setActiveSession(newSessionId);
        }
      }
      
      return filtered;
    });
  };

  // ===========================================================================
  // GESTION DES MESSAGES
  // ===========================================================================

  /**
   * Envoie un message à l'API et gère la réponse
   */
  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    let currentSessionId = activeSession;
    
    // Crée une nouvelle session si nécessaire
    if (!currentSessionId || !chatSessions.find(s => s.id === currentSessionId)) {
      currentSessionId = createNewSession();
      setActiveSession(currentSessionId);
    }

    // Détecte la langue du message
    const detectedLanguage = detectLanguage(input);

    // Crée le message utilisateur
    const userMessage: Message = {
      id: generateMessageId(),
      content: input,
      role: 'user',
      timestamp: new Date(),
      language: detectedLanguage
    };

    // Ajoute le message à la session
    setChatSessions(prev => prev.map(session => {
      if (session.id === currentSessionId) {
        const updatedSession = {
          ...session,
          messages: [...session.messages, userMessage]
        };
        
        // Met à jour la langue de la session si c'est le premier message
        if (session.messages.length === 0) {
          updatedSession.language = detectedLanguage;
        }
        
        return updatedSession;
      }
      return session;
    }));

    setInput('');
    setIsLoading(true);

    try {
      // Appel à l'API
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: input,
          language: detectedLanguage
        }),
      });

      let data;
      try {
        data = await response.json();
      } catch {
        const text = await response.text();
        throw new Error(`Invalid server response: ${text}`);
      }

      if (!response.ok) {
        throw new Error(data?.error || `API Error: ${response.status}`);
      }

      // Crée le message de l'assistant
      const assistantMessage: Message = {
        id: generateMessageId(),
        content: data.response,
        role: 'assistant',
        timestamp: new Date(),
        language: data.language || detectedLanguage
      };

      // Ajoute la réponse à la session
      setChatSessions(prev => prev.map(session => {
        if (session.id === currentSessionId) {
          return {
            ...session,
            messages: [...session.messages, assistantMessage]
          };
        }
        return session;
      }));

    } catch (err: any) {
      // Gestion des erreurs
      const errorMessage: Message = {
        id: generateMessageId(),
        content: `Error: ${err.message || 'Connection problem'}`,
        role: 'assistant',
        timestamp: new Date(),
      };

      setChatSessions(prev => prev.map(session => {
        if (session.id === currentSessionId) {
          return {
            ...session,
            messages: [...session.messages, errorMessage]
          };
        }
        return session;
      }));
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Gestion de la touche Entrée pour envoyer le message
   */
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // ===========================================================================
  // RENDU DU COMPOSANT
  // ===========================================================================

  return (
    <div className="flex h-screen bg-white">
      {/* Overlay pour mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* =======================================================================
         SIDEBAR GAUCHE - HISTORIQUE DES CONVERSATIONS
      ======================================================================= */}

      <div className={`
        fixed lg:static inset-y-0 left-0 z-30
        w-64 bg-gray-900 text-white flex flex-col transform transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Bouton Nouvelle conversation */}
        <div className="p-4 border-b border-gray-700">
          <button 
            onClick={createNewChat}
            className="w-full p-3 border border-gray-600 rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center space-x-2"
          >
            <span>+</span>
            <span>New conversation</span>
          </button>
        </div>

        {/* Liste des conversations */}
        <div className="flex-1 overflow-y-auto p-2">
          <div className="space-y-1">
            {chatSessions.map((session) => (
              <div
                key={session.id}
                onClick={() => {
                  setActiveSession(session.id);
                  setSidebarOpen(false);
                }}
                className={`p-3 rounded-lg cursor-pointer transition-colors flex items-center space-x-3 group ${
                  activeSession === session.id 
                    ? 'bg-gray-700' 
                    : 'hover:bg-gray-800'
                }`}
              >
                <span className="text-lg">{getSessionIcon(session)}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {session.title}
                  </div>
                  <div className="text-xs text-gray-400">
                    {formatDate(session.timestamp)}
                  </div>
                </div>
                <button
                  onClick={(e) => deleteSession(session.id, e)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-600 rounded text-lg"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* =====================================================================
           PIED DE PAGE DU SIDEBAR - AIDE ET UTILISATEUR
        ===================================================================== */}

        <div className="p-4 border-t border-gray-700">
          {/* Menu d'aide */}
          <div className="space-y-3">
            <button className="flex items-center space-x-3 p-2 hover:bg-gray-800 rounded-lg cursor-pointer w-full text-left">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-sm">Help</span>
            </button>
            <button className="flex items-center space-x-3 p-2 hover:bg-gray-800 rounded-lg cursor-pointer w-full text-left">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm">Activity</span>
            </button>
            <button className="flex items-center space-x-3 p-2 hover:bg-gray-800 rounded-lg cursor-pointer w-full text-left">
              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
              <span className="text-sm">Settings</span>
            </button>
          </div>

          <div className="my-4 border-t border-gray-700"></div>

          {/* Section utilisateur */}
          <div className="flex items-center space-x-3 p-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <span className="text-sm font-bold text-white">P</span>
            </div>
            <div className="flex-1">
              <div className="text-sm font-medium">POEKAI</div>
              <div className="text-xs text-gray-400">Free Plan</div>
            </div>
          </div>
        </div>
      </div>

      {/* =======================================================================
         ZONE PRINCIPALE DE CHAT
      ======================================================================= */}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-4 lg:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-sm font-bold text-white">P</span>
              </div>
              <h1 className="text-xl lg:text-2xl font-bold text-gray-900">POEKAI</h1>
            </div>
          </div>
          
          <button 
            onClick={createNewChat}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors lg:hidden"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>

        {/* Zone des messages */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6 bg-white">
          {/* État vide */}
          {messages.length === 0 && (
            <div className="text-center text-gray-500 mt-8 lg:mt-16">
              <div className="w-16 h-16 lg:w-20 lg:h-20 mx-auto mb-4 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
                <span className="text-2xl lg:text-3xl font-bold text-white">P</span>
              </div>
              <div className="text-lg lg:text-xl font-semibold mb-2">How can I help you today?</div>
              <div className="text-gray-400 text-sm lg:text-base">Ask me anything in any language</div>
            </div>
          )}
          
          {/* Liste des messages */}
          {messages.map(message => (
            <div key={message.id} className={`mb-4 lg:mb-6 ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
              <div className={`inline-block max-w-[85%] lg:max-w-[70%] p-3 lg:p-4 rounded-2xl ${
                message.role === 'user'
                  ? 'bg-blue-500 text-white rounded-br-none'
                  : message.content.includes('Error')
                    ? 'bg-red-100 text-red-800 border border-red-200'
                    : 'bg-gray-100 text-gray-800 rounded-bl-none'
              }`}>
                <div className="whitespace-pre-wrap break-words">
                  {message.content}
                </div>
              </div>
              <div className="text-xs text-gray-500 mt-1 mx-2">
                {message.timestamp.toLocaleTimeString(undefined, { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </div>
            </div>
          ))}
          
          {/* Indicateur de chargement */}
          {isLoading && (
            <div className="text-left mb-6">
              <div className="inline-block bg-gray-100 text-gray-800 p-4 rounded-2xl rounded-bl-none">
                <div className="flex space-x-2">
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* =====================================================================
           ZONE DE SAISIE DES MESSAGES
        ===================================================================== */}

        <div className="border-t border-gray-200 p-4 bg-white">
          <div className="flex space-x-3 max-w-4xl mx-auto">
            <div className="flex-1 relative">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Message POEKAI... (Any language supported)"
                className="w-full p-3 lg:p-4 pr-12 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-500"
                disabled={isLoading}
              />
              {input.trim() && (
                <button
                  onClick={() => setInput('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              )}
            </div>
            <button
              onClick={sendMessage}
              disabled={isLoading || !input.trim()}
              className="px-6 lg:px-8 py-3 lg:py-4 bg-blue-500 text-white rounded-xl hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium flex items-center space-x-2"
            >
              <span>Send</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
          <div className="text-xs text-center text-gray-500 mt-3 px-4">
            POEKAI can make mistakes. Check important information.
          </div>
        </div>
      </div>
    </div>
  );
}