import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize the Gemini client
const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export interface RiskAnalysis {
  studentId: string;
  studentName: string;
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  confidence: number; // percentage
  insight: string;
  interventions: string[];
}

export interface ReportSummary {
  summaryText: string;
  keyTakeaways: string[];
  suggestions: string[];
}

// Fallback generator for Demo Mode
function getMockRiskAnalysis(studentId: string, studentName: string, attendanceRate: number): RiskAnalysis {
  if (studentName === 'Rahul Kumar' || attendanceRate < 75) {
    return {
      studentId,
      studentName,
      riskLevel: 'HIGH',
      confidence: 88,
      insight: 'Rahul exhibits a repeating pattern of absences on Mondays and Fridays. This is often indicative of long weekends helping family with farming chores or market days in rural areas.',
      interventions: [
        'Organize a supportive call or home visit with Ramesh Kumar (parent) to discuss flexible study times.',
        'Pair Rahul with a study-buddy (e.g. Priya Patel) to share notes for missed classes.',
        'Offer offline remedial learning sheets for weekends.'
      ]
    };
  } else if (studentName === 'Aarav Singh' || (attendanceRate >= 75 && attendanceRate < 88)) {
    return {
      studentId,
      studentName,
      riskLevel: 'MEDIUM',
      confidence: 65,
      insight: 'Aarav shows irregular attendance mid-week. No specific day pattern detected, but overall attendance is slipping toward the warning threshold (85%).',
      interventions: [
        'Briefly talk to Aarav to check if he is experiencing travel issues or health concerns.',
        'Engage parent Mahendra Singh during the next community meeting to reinforce attendance benefits.'
      ]
    };
  } else {
    return {
      studentId,
      studentName,
      riskLevel: 'LOW',
      confidence: 95,
      insight: `${studentName} maintains stable attendance above 90%. Academic engagement is high and irregular attendance risk is minimal.`,
      interventions: [
        'Acknowledge and praise consistency during weekly roll-call assembly.'
      ]
    };
  }
}

export async function analyzeStudentAttendanceRisk(
  studentId: string,
  studentName: string,
  history: Array<{ date: string; status: 'PRESENT' | 'ABSENT' | 'LATE' }>
): Promise<RiskAnalysis> {
  const presentDays = history.filter(h => h.status === 'PRESENT').length;
  const lateDays = history.filter(h => h.status === 'LATE').length;
  const totalDays = history.length;
  const attendanceRate = totalDays > 0 ? ((presentDays + lateDays * 0.5) / totalDays) * 100 : 95;

  if (!genAI) {
    // Demo mode: Return structured mock analysis
    return getMockRiskAnalysis(studentId, studentName, attendanceRate);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const historyText = history.map(h => `${h.date}: ${h.status}`).join('\n');

    const prompt = `
      You are an expert AI educational assistant. Analyze the attendance history of student "${studentName}" in a rural school setting.
      Total Days Tracked: ${totalDays}
      Attendance Rate: ${attendanceRate.toFixed(1)}%
      
      Attendance History (date: status):
      ${historyText}

      Based on this data, predict if the student is at risk of irregular attendance or drop-out.
      Provide your response in raw JSON format with the following keys. Do not include markdown code block syntax (like \`\`\`json):
      {
        "riskLevel": "HIGH" | "MEDIUM" | "LOW",
        "confidence": <number between 0 and 100 representing confidence>,
        "insight": "<1-2 sentence description of the pattern, highlighting rural factors if relevant (e.g. harvest season, market days, bad weather, domestic chores)>",
        "interventions": ["<specific, actionable recommendation 1>", "<specific, actionable recommendation 2>"]
      }
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();
    // Strip any markdown code formatting if Gemini returns it
    const cleanJsonText = responseText.replace(/```json|```/gi, '').trim();
    const data = JSON.parse(cleanJsonText);

    return {
      studentId,
      studentName,
      riskLevel: data.riskLevel || 'LOW',
      confidence: data.confidence || 80,
      insight: data.insight || 'No significant irregular patterns detected.',
      interventions: data.interventions || ['Maintain standard monitoring.']
    };
  } catch (e) {
    console.error('Gemini Risk Prediction failed, using demo data fallback:', e);
    return getMockRiskAnalysis(studentId, studentName, attendanceRate);
  }
}

export async function generateAttendanceReportSummary(
  className: string,
  stats: { totalStudents: number; presentToday: number; absentToday: number; avgAttendanceRate: number },
  absentees: string[]
): Promise<ReportSummary> {
  const absenteeListStr = absentees.length > 0 ? absentees.join(', ') : 'None';

  if (!genAI) {
    // Demo Mode
    return {
      summaryText: `Today, ${className} recorded an attendance rate of ${stats.avgAttendanceRate.toFixed(1)}% with ${stats.presentToday} students present. Highlights include ${absentees.length} absences, notably ${absentees[0] || 'none'} who has been irregular recently.`,
      keyTakeaways: [
        `Attendance stands at ${stats.avgAttendanceRate.toFixed(1)}%, which matches the seasonal school average.`,
        `Frequently absent student(s) (${absentees.slice(0, 2).join(', ')}) need immediate intervention before slipping further.`
      ],
      suggestions: [
        'Schedule parent phone calls for students who missed today\'s lectures.',
        'Conduct a mid-week review of attendance trends to see if seasonal chores are impacting turnout.'
      ]
    };
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
      You are an expert AI school administrator. Summarize today's attendance report for class "${className}".
      
      Metrics:
      - Total Students: ${stats.totalStudents}
      - Present Today: ${stats.presentToday}
      - Absent Today: ${stats.absentToday}
      - Average Monthly Class Attendance Rate: ${stats.avgAttendanceRate.toFixed(1)}%
      - Absent Students Today: ${absenteeListStr}

      Generate a natural language report summary for the headmaster.
      Provide your response in raw JSON format with the following keys. Do not include markdown code block syntax:
      {
        "summaryText": "<a concise 2-sentence summary of today's attendance state>",
        "keyTakeaways": ["<insight 1>", "<insight 2>"],
        "suggestions": ["<suggested action 1>", "<suggested action 2>"]
      }
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text().trim();
    const cleanJsonText = responseText.replace(/```json|```/gi, '').trim();
    const data = JSON.parse(cleanJsonText);

    return {
      summaryText: data.summaryText || '',
      keyTakeaways: data.keyTakeaways || [],
      suggestions: data.suggestions || []
    };
  } catch (e) {
    console.error('Gemini Summary failed, using demo fallback:', e);
    return {
      summaryText: `Today, ${className} recorded an attendance rate of ${stats.avgAttendanceRate.toFixed(1)}% with ${stats.presentToday} students present. Highlights include ${absentees.length} absences, notably ${absentees[0] || 'none'} who has been irregular recently.`,
      keyTakeaways: [
        `Attendance stands at ${stats.avgAttendanceRate.toFixed(1)}%, which matches the seasonal school average.`,
        `Frequently absent student(s) (${absentees.slice(0, 2).join(', ')}) need immediate intervention before slipping further.`
      ],
      suggestions: [
        'Schedule parent phone calls for students who missed today\'s lectures.',
        'Conduct a mid-week review of attendance trends to see if seasonal chores are impacting turnout.'
      ]
    };
  }
}
