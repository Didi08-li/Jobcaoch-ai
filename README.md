# jobcoach-ai

Assistant pour les chercheurs d'emploi : rédaction et structuration de CV, relecture et audit ATS, rédaction de lettre de motivation, préparation d'entretien (méthode STAR et pitch 60s) et simulateur de recruteur avec débriefing.

## Installation locale

1. Installer les dépendances :
   ```bash
   npm install
   ```

2. Configurer les variables d'environnement :
   Copier `.env.example` vers `.env` et renseigner votre clé API Gemini :
   ```bash
   cp .env.example .env
   ```
   ```env
   GEMINI_API_KEY="votre_cle_api"
   ```

3. Lancer le serveur de développement (Express + Vite sur le port 3000) :
   ```bash
   npm run dev
   ```

4. Compiler pour la production :
   ```bash
   npm run build
   npm start
   ```
