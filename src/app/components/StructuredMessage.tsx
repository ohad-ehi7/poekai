// components/StructuredMessage.tsx
import React from 'react';

interface StructuredMessageProps {
  content: string;
  role: 'user' | 'assistant';
}

export const StructuredMessage: React.FC<StructuredMessageProps> = ({ content, role }) => {
  const renderStructuredContent = (text: string) => {
    // Séparation des lignes
    const lines = text.split('\n');
    let inList = false;
    let inCode = false;

    return lines.map((line, index) => {
      const trimmedLine = line.trim();

      // Titres avec ##
      if (trimmedLine.startsWith('## ')) {
        return (
          <h3 key={index} className="text-lg font-semibold mt-4 mb-2 text-gray-900">
            {trimmedLine.replace('## ', '')}
          </h3>
        );
      }

      // Sous-titres avec **
      if (trimmedLine.startsWith('**') && trimmedLine.endsWith('**')) {
        return (
          <h4 key={index} className="text-md font-medium mt-3 mb-1 text-gray-800">
            {trimmedLine.replace(/\*\*/g, '')}
          </h4>
        );
      }

      // Listes numérotées
      if (/^\d+\.\s/.test(trimmedLine)) {
        return (
          <div key={index} className="flex items-start ml-4 my-1">
            <span className="font-medium text-blue-600 mr-2 min-w-6">
              {trimmedLine.split('.')[0]}.
            </span>
            <span>{trimmedLine.replace(/^\d+\.\s/, '')}</span>
          </div>
        );
      }

      // Listes à puces
      if (trimmedLine.startsWith('• ') || trimmedLine.startsWith('- ')) {
        return (
          <div key={index} className="flex items-start ml-4 my-1">
            <span className="text-gray-600 mr-2">•</span>
            <span>{trimmedLine.slice(2)}</span>
          </div>
        );
      }

      // Séparateurs
      if (trimmedLine === '---' || trimmedLine === '***') {
        return <hr key={index} className="my-3 border-gray-300" />;
      }

      // Lignes vides
      if (trimmedLine === '') {
        return <br key={index} />;
      }

      // Texte normal avec emojis
      return (
        <p key={index} className="my-2 leading-relaxed">
          {line}
        </p>
      );
    });
  };

  return (
    <div className={`mb-6 ${role === 'user' ? 'text-right' : 'text-left'}`}>
      <div className={`inline-block max-w-[85%] lg:max-w-[70%] p-4 rounded-2xl ${
        role === 'user'
          ? 'bg-blue-500 text-white rounded-br-none'
          : 'bg-gray-50 text-gray-800 rounded-bl-none border border-gray-200'
      }`}>
        <div className="whitespace-pre-wrap break-words">
          {renderStructuredContent(content)}
        </div>
      </div>
    </div>
  );
};