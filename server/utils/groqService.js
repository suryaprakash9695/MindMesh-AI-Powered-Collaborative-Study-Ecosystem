const axios = require('axios');

class GroqService {
  constructor() {
    this.apiKey = process.env.GROQ_API_KEY;
    this.apiUrl = process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1/chat/completions';
    this.model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  }

  async makeRequest(messages, maxTokens = 2000) {
    try {
      const response = await axios.post(
        this.apiUrl,
        {
          model: this.model,
          messages: messages,
          max_tokens: maxTokens,
          temperature: 0.7
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      return response.data.choices[0].message.content;
    } catch (error) {
      console.error('Groq API Error:', error.response?.data || error.message);
      throw new Error('AI service temporarily unavailable. Please try again later.');
    }
  }

  async generateSummary(text) {
    const messages = [
      {
        role: 'system',
        content: 'You are an expert educational assistant. Generate concise, clear summaries of study materials that capture the main ideas and key concepts.'
      },
      {
        role: 'user',
        content: `Please provide a comprehensive summary (200-400 words) of the following study material:\n\n${text.substring(0, 8000)}`
      }
    ];

    return await this.makeRequest(messages, 1000);
  }

  async extractKeyPoints(text) {
    const messages = [
      {
        role: 'system',
        content: 'You are an expert educational assistant. Extract the most important key points from study materials in a clear, bullet-point format.'
      },
      {
        role: 'user',
        content: `Extract 5-10 key points from the following study material:\n\n${text.substring(0, 8000)}`
      }
    ];

    return await this.makeRequest(messages, 800);
  }

  async extractDefinitions(text) {
    const messages = [
      {
        role: 'system',
        content: 'You are an expert educational assistant. Identify and define important technical terms and concepts from study materials.'
      },
      {
        role: 'user',
        content: `Extract and define important terms and concepts from the following study material:\n\n${text.substring(0, 8000)}`
      }
    ];

    return await this.makeRequest(messages, 1000);
  }

  async generateQuestions(text) {
    const messages = [
      {
        role: 'system',
        content: 'You are an expert educational assistant. Generate relevant study questions that test understanding of the material.'
      },
      {
        role: 'user',
        content: `Generate 5-8 important questions based on the following study material:\n\n${text.substring(0, 8000)}`
      }
    ];

    return await this.makeRequest(messages, 800);
  }

  async generateQuiz(text, difficulty = 'medium', questionCount = 10, quizType = 'mcq') {
    let prompt = '';
    
    if (quizType === 'mcq') {
      prompt = `Generate ${questionCount} multiple-choice questions (MCQs) with ${difficulty} difficulty from the following study material. Format each question as:
Q1. [Question]
A) [Option A]
B) [Option B]
C) [Option C]
D) [Option D]
Correct Answer: [Letter]

Study Material:\n${text.substring(0, 8000)}`;
    } else if (quizType === 'true_false') {
      prompt = `Generate ${questionCount} true/false questions with ${difficulty} difficulty from the following study material. Format each question as:
Q1. [Statement]
Answer: [True/False]

Study Material:\n${text.substring(0, 8000)}`;
    } else if (quizType === 'long') {
      prompt = `Generate ${questionCount} long-form questions with ${difficulty} difficulty from the following study material. These should require detailed explanations.

Study Material:\n${text.substring(0, 8000)}`;
    } else if (quizType === 'viva') {
      prompt = `Generate ${questionCount} viva-style oral examination questions with ${difficulty} difficulty from the following study material. These should test deep understanding and application.

Study Material:\n${text.substring(0, 8000)}`;
    }

    const messages = [
      {
        role: 'system',
        content: 'You are an expert educational assistant specializing in creating assessment questions. Generate clear, accurate, and pedagogically sound questions.'
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    return await this.makeRequest(messages, 2000);
  }

  async generateFlashcards(text, count = 10) {
    const messages = [
      {
        role: 'system',
        content: 'You are an expert educational assistant. Create effective flashcards for spaced repetition learning.'
      },
      {
        role: 'user',
        content: `Generate ${count} flashcards from the following study material. Format each as:
Front: [Question/Term]
Back: [Answer/Definition]

Study Material:\n${text.substring(0, 8000)}`
      }
    ];

    return await this.makeRequest(messages, 1500);
  }

  async solveDoubt(question, mode = 'simple') {
    let systemPrompt = '';
    let maxWords = 150;

    if (mode === 'simple') {
      systemPrompt = 'You are a helpful tutor. Provide brief, easy-to-understand answers suitable for quick clarification.';
      maxWords = 150;
    } else if (mode === 'detailed') {
      systemPrompt = 'You are an expert educator. Provide comprehensive explanations with examples, analogies, and step-by-step breakdowns.';
      maxWords = 500;
    } else if (mode === 'exam') {
      systemPrompt = 'You are an exam preparation expert. Provide answers formatted for exam-style responses with proper structure, key points, and relevant examples.';
      maxWords = 400;
    }

    const messages = [
      {
        role: 'system',
        content: systemPrompt
      },
      {
        role: 'user',
        content: `Question: ${question}\n\nProvide an answer in approximately ${maxWords} words.`
      }
    ];

    return await this.makeRequest(messages, 1000);
  }

  async generateStudyPlan(subjects, examDate, weakSubjects = []) {
    const messages = [
      {
        role: 'system',
        content: 'You are an expert study planner. Create personalized, realistic study timetables that optimize learning efficiency.'
      },
      {
        role: 'user',
        content: `Create a detailed study plan with the following parameters:
- Subjects: ${subjects.join(', ')}
- Exam Date: ${examDate}
- Weak Subjects (need more time): ${weakSubjects.join(', ') || 'None'}

Allocate 50% more study time to weak subjects. Provide a day-by-day breakdown with specific topics and time allocations.`
      }
    ];

    return await this.makeRequest(messages, 2000);
  }

  async analyzePYQ(extractedQuestions) {
    const messages = [
      {
        role: 'system',
        content: 'You are an expert at analyzing previous year question papers. Identify patterns, important topics, and predict likely questions.'
      },
      {
        role: 'user',
        content: `Analyze the following previous year questions and provide:
1. Topic frequency analysis
2. High-importance topics (appearing 50%+ of the time)
3. 10-20 predicted questions for upcoming exams

Questions:\n${extractedQuestions.substring(0, 8000)}`
      }
    ];

    return await this.makeRequest(messages, 2000);
  }

  async generateRevisionMaterial(text, type = 'one_shot') {
    let prompt = '';

    if (type === 'one_shot') {
      prompt = `Create ultra-condensed one-shot notes (20% of original length) from the following material. Focus on the most critical information only:\n\n${text.substring(0, 8000)}`;
    } else if (type === 'rapid') {
      prompt = `Create rapid revision notes in bullet-point format (max 10 points per topic) from the following material:\n\n${text.substring(0, 8000)}`;
    } else if (type === 'formula_sheet') {
      prompt = `Extract and organize all formulas, equations, and key facts from the following material. Group by topic/chapter:\n\n${text.substring(0, 8000)}`;
    }

    const messages = [
      {
        role: 'system',
        content: 'You are an expert at creating effective revision materials. Focus on clarity, conciseness, and retention.'
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    return await this.makeRequest(messages, 1500);
  }
}

module.exports = new GroqService();
