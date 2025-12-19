import { GoogleGenAI } from "@google/genai";
import { GameState, Piece } from '../types';
import { getValidHorseMoves, isUnderAttack } from './chessLogic';

// We assume the API key is injected via environment variable
const apiKey = process.env.API_KEY || ''; 

let ai: GoogleGenAI | null = null;

try {
  if (apiKey) {
    ai = new GoogleGenAI({ apiKey });
  }
} catch (e) {
  console.error("Failed to initialize Gemini Client", e);
}

export const getAIHint = async (gameState: GameState): Promise<string> => {
  if (!ai) return "API Key not configured. Unable to fetch hint.";

  const { pieces, playerPos } = gameState;
  
  // Construct a textual representation of the board
  let boardDesc = `Current Level.\n`;
  boardDesc += `Player Horse is at (${playerPos.x}, ${playerPos.y}).\n`;
  boardDesc += `Enemies are at:\n`;
  pieces.filter(p => p.side === 'BLACK' && !p.isDead).forEach(p => {
    boardDesc += `- ${p.type} at (${p.position.x}, ${p.position.y})\n`;
  });

  const validMoves = getValidHorseMoves(playerPos, pieces);
  const safeMoves = validMoves.filter(m => !isUnderAttack(m, pieces));

  boardDesc += `Possible valid moves for Horse: ${JSON.stringify(validMoves)}.\n`;
  boardDesc += `Safe moves (not under attack): ${JSON.stringify(safeMoves)}.\n`;

  const prompt = `
    You are an expert Chinese Chess (Xiangqi) tutor helping a player solve a "Knight Rush" puzzle.
    The goal is to reach the target or capture the General using ONLY the Horse.
    
    Current Board State:
    ${boardDesc}
    
    The player is stuck. Analyze the board. 
    1. Identify the immediate threats.
    2. Suggest the BEST next move coordinates (x, y) for the Horse.
    3. Explain WHY briefly (e.g., "This move forks the Rook" or "This path avoids the Cannon's line of fire").
    
    Keep the response short, encouraging, and tactical. Max 3 sentences.
  `;

  try {
    const model = ai.models.generateContent({
        model: 'gemini-3-flash-preview', 
        contents: prompt
    });

    const response = await model;
    return response.text || "Keep trying! Look for safe spots.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I'm having trouble analyzing the board right now. Check your connection or API key.";
  }
};