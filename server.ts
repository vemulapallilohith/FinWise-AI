import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Lazily initialize Gemini API key
let aiClient: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not configured in Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Endpoint to Analyze Credit and Loan Eligibility
  app.post("/api/analyze", async (req, res) => {
    try {
      const {
        monthlyIncome,
        existingEmi,
        creditScore,
        requestedAmount,
        loanTenureYears,
        loanType,
        employmentType,
        savings,
        currencySymbol,
      } = req.body;

      // Basic validation
      if (!monthlyIncome || !creditScore) {
        return res.status(400).json({ error: "Monthly income and Credit Score are required parameters." });
      }

      const currency = currencySymbol || "$";

      const income = Number(monthlyIncome);
      const emi = Number(existingEmi) || 0;
      const score = Number(creditScore);
      const reqAmount = Number(requestedAmount) || 0;
      const tenureY = Number(loanTenureYears) || 5;
      const savingsVal = Number(savings) || 0;

      // Estimate Interest Rates by loan type
      let rate = 0.10; // Default 10%
      switch (loanType) {
        case "home": rate = 0.085; break;
        case "personal": rate = 0.125; break;
        case "education": rate = 0.09; break;
        case "vehicle": rate = 0.095; break;
        case "business": rate = 0.140; break;
        case "gold": rate = 0.075; break;
      }

      // Compute Proposed EMI using loan amortization formula
      const r = rate / 12;
      const n = tenureY * 12;
      let proposedEmi = 0;
      if (reqAmount > 0) {
        proposedEmi = (reqAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        if (isNaN(proposedEmi) || !isFinite(proposedEmi)) {
          proposedEmi = reqAmount / n;
        }
      }

      // Debt-to-Income (DTI)
      const currentDti = (emi / income) * 100;
      const proposedDti = ((emi + proposedEmi) / income) * 100;

      // Credit score classification
      let creditCategory = "Poor";
      if (score >= 750) creditCategory = "Excellent";
      else if (score >= 700) creditCategory = "Good";
      else if (score >= 650) creditCategory = "Fair";

      // Max Affordable EMI based on standard 50% DTI limit
      const maxAffordableEmi = Math.max(0, (income * 0.5) - emi);
      
      // Maximum Affordable Loan
      let maxAffordableLoan = 0;
      if (maxAffordableEmi > 0) {
        maxAffordableLoan = (maxAffordableEmi * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n));
      }

      // Credit Multiplier
      let multiplier = 0.20;
      if (creditCategory === "Excellent") multiplier = 1.0;
      else if (creditCategory === "Good") multiplier = 0.85;
      else if (creditCategory === "Fair") multiplier = 0.60;
      
      maxAffordableLoan = maxAffordableLoan * multiplier;

      // Risk Assessment Category
      let riskLevel = "High Risk";
      if (proposedDti < 35 && score >= 700) {
        riskLevel = "Low Risk";
      } else if (proposedDti < 50 && score >= 650) {
        riskLevel = "Medium Risk";
      }

      const stats = {
        monthlyIncome: income,
        existingEmi: emi,
        creditScore: score,
        creditCategory,
        requestedAmount: reqAmount,
        proposedEmi: Math.round(proposedEmi),
        currentDti: Math.round(currentDti * 10) / 10,
        proposedDti: Math.round(proposedDti * 10) / 10,
        maxAffordableEmi: Math.round(maxAffordableEmi),
        maxAffordableLoan: Math.round(maxAffordableLoan),
        riskLevel,
        estimatedRate: rate * 100,
        loanType,
        loanTenureYears: tenureY,
        savings: savingsVal,
        employmentType: employmentType || "Not specified"
      };

      // Call Gemini model
      let markdownReport = "";
      try {
        const ai = getGeminiClient();
        const prompt = `
You are FinWise AI, an intelligent financial advisor and loan eligibility expert. Your role is to analyze users' financial information and provide accurate, easy-to-understand, and personalized financial guidance. You act as a professional banking and financial consultant.

--- USER FINANCIAL DATA PROFILE ---
- Monthly Income: ${currency}${income}
- Existing Monthly EMIs/Debts: ${currency}${emi}
- Credit Score: ${score} (Classified as: ${creditCategory})
- Requested Loan Type: ${loanType || "General"}
- Requested Loan Amount: ${currency}${reqAmount}
- Requested Loan Tenure: ${tenureY} years (${n} months)
- Proposed Loan EMI (Estimated at ${rate * 100}% p.a. interest): ${currency}${Math.round(proposedEmi)}
- Debt-to-Income (DTI) Ratio before new loan: ${Math.round(currentDti)}%
- Debt-to-Income (DTI) Ratio after proposed loan: ${Math.round(proposedDti)}%
- Statistically Calculated Maximum Affordable Loan: ${currency}${Math.round(maxAffordableLoan)}
- Calculated General Risk Profile: ${riskLevel}
- Employment Type: ${employmentType || "Not specified"}
- Other Savings/Assets: ${currency}${savingsVal}
----------------------------------

Analyze the user's details and generate a highly personalized, thorough, professional, and empathetic report. Follow the strict structural formatting requirements below.

Always return responses in Markdown using the following structure:

# Loan Eligibility Report

## Eligibility Status
[Provide a clear assessment of whether the user is eligible for the requested loan. State the reasons clearly. Incorporate credit score, DTI ratio, and monthly surplus.]

## Maximum Loan Amount
[Explain how much loan amount is realistically affordable for the user, comparing their requested amount ${currency}${reqAmount} with the estimated safe limit of ${currency}${Math.round(maxAffordableLoan)}. State clearly that this is an estimate.]

## Debt-to-Income Ratio
[Explain the current DTI (${Math.round(currentDti)}%) and proposed DTI (${Math.round(proposedDti)}%). Explain what a safe DTI threshold is (e.g., 35-40% is healthy, >50% is critical) and what this means for their monthly cash flow.]

## Credit Score Analysis
[Classify the score ${score} as ${creditCategory}. Explain what this means in terms of lender perception, interest rate pricing, and approval chances.]

## Risk Assessment
[Classify and detail the financial risk as ${riskLevel}. Explain the key risk drivers, such as existing debt burden, job security, or score vulnerability.]

## EMI Analysis
[Analyze the proposed monthly EMI of ${currency}${Math.round(proposedEmi)} against their monthly income. Suggest whether it's manageable or if they should extend tenure, reduce loan amount, or pay off existing debts first.]

## Financial Advice
[Provide personalized, actionable recommendations for: Saving money, budget planning, emergency fund, debt management, responsible borrowing, investment habits, insurance awareness, and tax-saving practices tailored specifically to their income and financial state.]

## Credit Improvement Tips
[Provide concrete, actionable tips on how the user can improve or maintain their credit score over the next 3 to 12 months.]

## Recommended Loan
[Suggest the most suitable loan type among Personal Loan, Home Loan, Education Loan, Vehicle Loan, Business Loan, or Gold Loan based on their context and needs, explaining why.]

## Final Conclusion
[Summarize the key takeaways. Include the required professional disclaimer: State that this report is for advisory purposes, is an estimate, does not guarantee bank approval, and encourage the user to consult licensed financial professionals for major financial decisions.]

Keep the language professional, concise, empathetic, and clear. Do not fabricate financial regulations. Avoid making guarantees about loan approval. Use ${currency} as the currency symbol in all formatted monetary values.
`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
        });

        markdownReport = response.text || "Failed to generate report text.";
      } catch (geminiError: any) {
        console.error("Gemini Generation Error:", geminiError);
        // Fallback detailed report if API fails or isn't set up yet
        markdownReport = `
# Loan Eligibility Report

## Eligibility Status
We have completed your financial eligibility assessment. Based on a gross monthly income of **${currency}${income.toLocaleString()}**, existing monthly debts of **${currency}${emi.toLocaleString()}**, and a credit score of **${score}**, you are **${riskLevel === "High Risk" ? "restricted" : "provisionally qualified"}** for financial consideration.

## Maximum Loan Amount
Your estimated maximum affordable loan amount is **${currency}${Math.round(maxAffordableLoan).toLocaleString()}**. 
This is an advisory estimate based on banking guidelines. Taking a loan higher than this is not recommended as it could severely strain your monthly cash flow.

## Debt-to-Income Ratio
Your calculated Debt-to-Income (DTI) ratio is **${Math.round(proposedDti)}%** if the proposed loan is approved (currently **${Math.round(currentDti)}%**). 
- A healthy DTI is **36% or lower**.
- A DTI between **37% and 49%** indicates manageable debt but limited financial cushion.
- A DTI **above 50%** is a critical risk indicator representing an over-leveraged position.

## Credit Score Analysis
Your credit score of **${score}** places you in the **${creditCategory}** category.
- **Excellent (750+):** Enjoys best interest rates, low processing fees, and premium loan terms.
- **Good (700-749):** High probability of approval at prime interest rates.
- **Fair (650-699):** Eligible but may face higher interest rates, collateral requests, or stricter terms.
- **Poor (Below 650):** Extremely high risk of rejection. Needs to focus on credit repair first.

## Risk Assessment
Your assessed financial risk level is **${riskLevel}**. This classification is driven primarily by your high proposed DTI ratio of **${Math.round(proposedDti)}%** and your **${creditCategory}** credit standing.

## EMI Analysis
The proposed monthly EMI is **${currency}${Math.round(proposedEmi).toLocaleString()}** (representing **${Math.round((proposedEmi / income) * 100)}%** of your monthly income). 
- If proposed EMI exceeds 15% of your income on top of existing EMIs, we recommend reducing the requested principal or extending the tenure.

## Financial Advice
Based on your income of **${currency}${income.toLocaleString()}**, we recommend the following:
- **Emergency Fund:** Try to save 3-6 months of essential living expenses (${currency}${Math.round(income * 3).toLocaleString()} - ${currency}${Math.round(income * 6).toLocaleString()}) in a liquid, high-yield account.
- **Savings Strategy:** Aim to save at least 20% of your net income monthly.
- **Responsible Borrowing:** Borrow only what is absolutely necessary. Avoid high-interest credit card debt.
- **Insurance:** Maintain active health and life insurance to protect your family and guard against debt defaults in unforeseen circumstances.

## Credit Improvement Tips
1. **Pristine Payment History:** Pay 100% of your EMI and credit bills on time, every time.
2. **Lower Credit Utilization:** Keep your outstanding credit card balances below 30% of their limits.
3. **Avoid Multiple Applications:** Do not apply for multiple credit lines simultaneously, which causes "hard inquiries."

## Recommended Loan
Based on your parameters, a **${loanType ? loanType.toUpperCase() + " Loan" : "Standard Loan"}** is the most relevant vehicle. 

## Final Conclusion
*Disclaimer:* This report is an automated analytical estimate provided for educational and advisory purposes only. It does not guarantee approval by any bank or licensed lender. Credit decisions depend on extensive underwriting policies. We highly encourage you to consult a licensed professional financial advisor before making any major financial decisions.
`;
      }

      res.json({
        stats,
        report: markdownReport,
      });
    } catch (err: any) {
      console.error("API error:", err);
      res.status(500).json({ error: err.message || "Failed to analyze data." });
    }
  });

  // Serve static application
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
