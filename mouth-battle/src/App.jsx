import React, { useState } from 'react';
import HomePage from './components/HomePage';
import ChatRoom from './components/ChatRoom';
import ReviewPanel from './components/ReviewPanel';

function App() {
  const [view, setView] = useState('home'); // home, chat, review
  const [currentScenario, setCurrentScenario] = useState(null);
  const [userResponse, setUserResponse] = useState(null);

  const handleSelectScenario = (scenario) => {
    setCurrentScenario(scenario);
    setView('chat');
  };

  const handleChatSubmit = (response) => {
    setUserResponse(response);
    setView('review');
  };

  const handleBackToHome = () => {
    setView('home');
    setCurrentScenario(null);
    setUserResponse(null);
  };

  const handleRetry = () => {
    setView('chat');
    setUserResponse(null);
  };

  return (
    <div className="font-sans text-slate-900 antialiased">
      {view === 'home' && (
        <HomePage onSelectScenario={handleSelectScenario} />
      )}
      
      {view === 'chat' && currentScenario && (
        <ChatRoom 
          scenario={currentScenario} 
          onBack={handleBackToHome}
          onSubmit={handleChatSubmit}
        />
      )}
      
      {view === 'review' && currentScenario && (
        <ReviewPanel 
          scenario={currentScenario}
          userResponse={userResponse}
          onRetry={handleRetry}
          onHome={handleBackToHome}
        />
      )}
    </div>
  );
}

export default App;
