require('dotenv').config(); 
const express=require('express');
const path=require('path');
const PrismaClient=require('@prisma/client').PrismaClient;
const prisma=new PrismaClient();
const cors=require('cors');
const jwt=require('jsonwebtoken');

const app=express();
const  PORT=process.env.PORT||5000;
const JWT_SECRET=process.env.JWT_SECRET || "your_jwt_secret_key";
//middleware
app.use(cors());
app.use(express.json());
