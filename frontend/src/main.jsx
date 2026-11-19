import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';

// React 앱을 index.html의 root 요소에 연결하는 시작 파일
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
