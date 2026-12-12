# SavePoint — Personal Finance Management System

SavePoint is a responsive, browser-based personal finance tracker built as an Internet Programming (IP) mini project. It helps users record income and expenses, understand spending patterns, manage budgets, set savings goals, and view financial reports.

## Features

- **Dashboard:** income, expenses, remaining balance, savings rate, financial status, and recent transactions
- **Transaction management:** add, search, filter, view, and delete income or expense records
- **Monthly analysis:** filter dashboard data by month
- **Reports:** pie/doughnut charts and monthly income-versus-expense bar charts
- **Budget planning:** overall monthly budget and category-wise budget limits
- **Savings goals:** create or update a savings target and track progress
- **CSV export:** download all transactions as a CSV file
- **Data persistence:** transactions, budgets, savings goals, and theme preference are stored in browser `localStorage`
- **Dark mode:** switch between light and dark themes
- **Responsive interface:** works on desktop, tablet, and mobile screens

## Tech Stack

- HTML5
- CSS3
- JavaScript
- Chart.js 4.4.1
- Google Fonts — Poppins
- Browser Local Storage

No backend or database is required.

## Project Files

```text
index.html                           Main application interface
style.css                            Layout, components, responsive styles, and themes
script.js                            Application logic, storage, calculations, and charts
Personal_Finance_Management_System_Project_Report.docx
README.md
```

## Run the Project

### Option 1: Open directly

Open `index.html` in a modern browser.

### Option 2: Use a local server

From the project folder:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

> Internet access is needed to load Chart.js and Poppins from their CDNs.

## Usage

1. Open **Add Transaction**, enter a title, amount, type, category, date, and optional note.
2. View totals and spending insights on the **Dashboard**.
3. Use **Transactions** to search, filter, export, or delete records.
4. Set the overall and category budgets under **Budget & Goals**.
5. Create or update a savings target in the same section.
6. Open **Reports & Charts** for visual analysis.
7. Use **Reset Sample** to restore the included demonstration data and default budgets.

## Data Storage

The application stores data in browser `localStorage` using:

- `pfms_data` — transactions
- `pfms_budget` — monthly budget
- `pfms_category_budgets` — category limits
- `pfms_goal` — savings goal
- `pfms_theme` — selected theme

Clearing browser site data removes all saved application data.

