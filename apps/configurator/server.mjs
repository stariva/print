import express from "express";
import { api } from "./api.mjs";

api.use(express.static("dist"));
api.listen(Number(process.env.PORT || 4173));
