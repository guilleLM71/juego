import React from 'react'
import ReactDOM from 'react-dom/client'
import { Game } from './Game'
import './style.css'

ReactDOM.createRoot(document.getElementById('app') as HTMLElement).render(
  <React.StrictMode>
    <Game />
  </React.StrictMode>,
)
