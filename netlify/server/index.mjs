import { onShutdown } from '@netlify/server';
import { getStore } from '@netlify/blobs';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { initDB, flushDB } from '../../models/db.js';
import app from '../../server.js';

// Keep runtime dependencies visible to Netlify's server bundler. The app itself
// loads them with CommonJS require(), which the ESM bundle tracer cannot see.
globalThis.__farhanPartsDeps = {
  getStore, express, cookieParser, cors, jwt, bcrypt, multer
};

// Load persisted store data from Netlify Blobs before the app accepts traffic.
await initDB();
// models/db.js creates and repairs the single super-admin account on load.

onShutdown(async ({ drained }) => {
  await drained;
  await flushDB();
});

app.listen(process.env.PORT || 3000);

export const config = {
  region: 'fra',
  includedFiles: ['public/**']
};
