import React from 'react';
import { createRoot } from 'react-dom/client';
import '@openuidev/react-ui/styles/index.css';
import './styles.css';
import App from './App.jsx';

class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('MemoryLab OpenUI root error', error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="ml-fatal">
          <h1>界面加载失败</h1>
          <p>{String(this.state.error.message || this.state.error)}</p>
          <button type="button" onClick={() => window.location.reload()}>重新加载</button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>,
);
