import express from 'express';
import app from './backend/src/app.js';

// Vercel detects this Express entrypoint and serves the API and SPA from one origin.
void express;
export default app;
