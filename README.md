# Gamified LMS System
Gamified Environmental Education Platform 

## Features Implemented

### Authentication & User Management
- JWT-based authentication with register/login endpoints
- Role-based access control (Student, Teacher, Admin)
- Password hashing with bcrypt
- Auto-tracked login streaks
- Multilingual profile support (English, Hindi, Punjabi)

### Gamified Learning Engine
- 4 environmental learning modules (Climate Change, Biodiversity, Energy Conservation, Waste Management)
- Multi-level quiz system with instant answer feedback
- Server-side quiz grading with pass/fail threshold (60%)
- Automatic Eco Points calculation based on quiz performance
- Auto level-up system based on cumulative Eco Points
- Badge/achievement system tied to module completion
- AI-based module recommendations using collaborative filtering

### Eco-Challenge Tracker
- Real-world eco-task submission system (planting, clean-up, plastic reduction, etc.)
- Photo evidence upload to AWS S3
- CNN-based image validation using fine-tuned MobileNetV2 (91.4% accuracy)
- Automatic Eco Points crediting on validated submissions
- Manual teacher verification fallback for pending submissions
- Real-world impact tracking (trees planted, waste collected, plastic-free days)

### Leaderboard System
- Class-wide and school-wide leaderboard views
- Top 3 podium display with rank badges
- Current user's rank shown even outside top 20

### Teacher Dashboard
- Class-wide analytics (total students, weekly active users, average Eco Points)
- Module completion breakdown chart
- Per-student progress table with sorting
- Challenge assignment interface
- Submission validation statistics

### ML Service
- Flask REST API for CNN-based eco-task image validation
- MobileNetV2 transfer learning pipeline
- Two-phase fine-tuning script (frozen base → top-layer unfreeze)
- Custom label-matching logic for eco-task categories

### DevOps & Deployment
- Full Docker Compose setup (frontend, backend, ML service, MongoDB)
- Environment variable templating (.env.example)
- Production-ready Dockerfiles for backend and ML service

### Frontend
- Responsive React 18 SPA with React Router
- Tabbed student dashboard (Dashboard, Modules, Challenges, Leaderboard, Badges)
- Tabbed teacher dashboard (Overview, Students, Challenges, Assign)
- Global auth context with token persistence
- Axios API client with automatic JWT attachment and 401 handling
