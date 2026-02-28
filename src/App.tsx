import { useEffect, useState } from 'react';
import { JiraTicketData } from './types';

// Replace with your actual Google Apps Script Webhook URL
const WEBHOOK_URL = 'https://script.google.com/a/macros/bigtincan.com/s/AKfycbyrNtp2lflOWV36aD4bVnxUPKihZVdNvmGV_x4QS9LohMcG1p0A-cv0ZGvBlHT-PH_kHw/exec';

const MODULE_OPTIONS = [
  "",
  "CloudServices",
  "Config",
  "CRMCon",
  "Dashboard",
  "Device API, iOS",
  "DeviceAPI",
  "DSR",
  "DTO Migration",
  "Email",
  "File",
  "iOS",
  "MigtoTypeScript",
  "PitchBuilder",
  "PubAPI",
  "Search",
  "Share",
  "SQS",
  "Story",
  "Tab",
  "Template",
  "Users"
];

const LAST_WEEK_STATUS_OPTIONS = [
  "",
  "Carry Forward",
  "Code review",
  "Done",
  "In Development",
  "In Progress",
  "New",
  "New Issue by Qa",
  "Not Started",
  "Ready For Testing"
];

const STATUS_OPTIONS = [
  "",
  "Code review",
  "Done",
  "In Development",
  "In Progress",
  "New Issue by Qa",
  "Not Started",
  "Ready For Testing",
  "Ready to Merge"
];

function App() {
  const [formData, setFormData] = useState<JiraTicketData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchJiraData = async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        if (tab?.id) {
          if (!tab.url?.includes('atlassian.net')) {
            setErrorMsg("This does not appear to be a Jira page.");
            setLoading(false);
            return;
          }

          const results = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: () => {
              const titleEl = document.querySelector('h1[data-testid="issue.views.issue-base.foundation.summary.heading"]')
                || document.querySelector('#summary-val')
                || document.querySelector('[data-test-id="issue.views.issue-base.foundation.summary.heading"]');

              const ticketIdEl = document.querySelector('a[data-testid="issue.views.issue-base.foundation.breadcrumbs.current-issue.item"]')
                || document.querySelector('#key-val')
                || document.querySelector('[data-test-id="issue.views.issue-base.foundation.breadcrumbs.current-issue.item"]');

              const statusEl = document.querySelector('span[data-testid="issue.field.status.common.ui.readonly.status-lozenge"]')
                || document.querySelector('#status-val')
                || document.querySelector('[data-test-id="issue.field.status.common.ui.readonly.status-lozenge"]');

              const priorityEl = document.querySelector('img[src*="priority"]')
                || document.querySelector('#priority-val img');

              const rawTitle = titleEl ? titleEl.textContent?.trim() || "" : "";
              // Fall back to window.location.href to capture the current Jira ticket URL if the element isn't found
              const ticketId = ticketIdEl ? ticketIdEl.textContent?.trim() || "" : window.location.href;
              const ticketIdUrl = ticketId ? `https://bigtincan.atlassian.net/browse/${ticketId}` : "";
              const rawStatus = statusEl ? statusEl.textContent?.trim() || "" : "";

              let mappedPriority: 'H' | 'M' | 'L' | 'C' = 'M';
              if (priorityEl) {
                const altText = priorityEl.getAttribute('alt')?.toLowerCase() || priorityEl.getAttribute('title')?.toLowerCase() || "";
                if (altText.includes('high')) mappedPriority = 'H';
                else if (altText.includes('highest')) mappedPriority = 'C';
                else if (altText.includes('lowest') || altText.includes('low')) mappedPriority = 'L';
              }

              let mappedStatus: string = 'Not Started';
              const s = rawStatus.toLowerCase();
              if (s.includes('progress') || s.includes('doing') || s.includes('development')) mappedStatus = 'In Progress';
              else if (s.includes('done') || s.includes('resolved') || s.includes('closed')) mappedStatus = 'Done';
              else if (s.includes('qa') || s.includes('test')) mappedStatus = 'Ready For Testing';
              else if (s.includes('review')) mappedStatus = 'Code review';
              else if (s.includes('merge')) mappedStatus = 'Ready to Merge';

              const now = new Date();

              // Calculate Monday of the current week
              const currentDay = now.getDay();
              const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay; // If Sunday, go back 6 days, else back (1 - day)
              const monday = new Date(now);
              monday.setDate(now.getDate() + distanceToMonday);

              // Calculate Friday of the current week (Monday + 4 days)
              const friday = new Date(monday);
              friday.setDate(monday.getDate() + 4);

              const formatTzDate = (d: Date) => {
                const mo = String(d.getMonth() + 1).padStart(2, '0');
                const da = String(d.getDate()).padStart(2, '0');
                const yr = d.getFullYear();
                return `${mo}/${da}/${yr}`;
              };

              const week = `${formatTzDate(monday)} - ${formatTzDate(friday)}`;

              const today = now.toISOString().split('T')[0];

              // End date is tomorrow, unless it's Friday (day 5)
              const endDateObj = new Date(now);
              if (currentDay !== 5) {
                endDateObj.setDate(now.getDate() + 1);
              }
              const endDateStr = endDateObj.toISOString().split('T')[0];

              return {
                week,
                teamMember: "Pravin Nalawade",
                ticketId,
                module1: "",
                module2: "",
                taskId: ticketIdUrl,
                taskDescription: rawTitle,
                priority: mappedPriority,
                startDate: today,
                endDate: endDateStr,
                status: mappedStatus,
                comments: "",
                lastWeekStatus: "New"
              };
            }
          });

          if (results && results[0] && results[0].result) {
            setFormData(results[0].result as JiraTicketData);
          } else {
            setErrorMsg("Could not extract data from the page.");
          }
        } else {
          setErrorMsg("Could not find active tab.");
        }
      } catch (error: any) {
        console.error("Failed to query tab or inject script", error);
        setErrorMsg("Error injecting script: " + (error?.message || "Unknown error"));
      } finally {
        setLoading(false);
      }
    };

    fetchJiraData();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (formData) {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSave = async () => {
    if (!formData) return;
    setSaving(true);
    setSaveStatus('idle');

    try {
      await fetch(WEBHOOK_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: JSON.stringify(formData),
      });

      // no-cors returns opaque response, so we assume success if no exception is thrown
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (error) {
      console.error("Error saving data:", error);
      setSaveStatus('error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6 bg-gray-50 text-gray-700 animate-pulse">
        <p className="text-sm font-medium">Scraping Jira details...</p>
      </div>
    );
  }

  if (!formData) {
    return (
      <div className="p-5 bg-white shadow-lg space-y-3">
        <h2 className="text-lg font-semibold text-gray-800">No Jira Data Found</h2>
        {errorMsg ? (
          <p className="text-sm text-red-600 bg-red-50 p-3 rounded border border-red-200 whitespace-pre-wrap">{errorMsg}</p>
        ) : (
          <p className="text-sm text-gray-500">Please make sure you are on a Jira ticket page.</p>
        )}
      </div>
    );
  }

  return (
    <div className="w-[450px] p-5 bg-white shadow-md rounded-md flex flex-col space-y-4">
      <div className="flex justify-between items-center border-b pb-2">
        <h1 className="text-lg font-bold text-blue-700 flex items-center space-x-2">
          <span>Jira Scraper</span>
        </h1>
        <span className="text-xs bg-blue-100 text-blue-700 font-semibold px-2 py-1 rounded-full">{formData.ticketId}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        {/* Read-only fields derived from context */}
        <div className="col-span-1 border rounded px-3 py-2 bg-gray-50">
          <label className="block text-xs font-semibold text-gray-500 mb-1">Week</label>
          <div className="font-medium text-gray-800">{formData.week}</div>
        </div>
        <div className="col-span-1 border rounded px-3 py-2 bg-gray-50">
          <label className="block text-xs font-semibold text-gray-500 mb-1">Team Member</label>
          <div className="font-medium text-gray-800">{formData.teamMember}</div>
        </div>

        <div className="col-span-2 space-y-1">
          <label className="block text-xs font-semibold text-gray-600">Task Description</label>
          <input
            type="text"
            name="taskDescription"
            value={formData.taskDescription}
            onChange={handleChange}
            className="w-full border rounded text-sm px-2 py-1 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-600">Module 1</label>
          <select
            name="module1"
            value={formData.module1}
            onChange={handleChange}
            className="w-full border rounded text-sm px-2 py-1.5 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
          >
            {MODULE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt || "Select Module 1..."}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-600">Module 2</label>
          <select
            name="module2"
            value={formData.module2}
            onChange={handleChange}
            className="w-full border rounded text-sm px-2 py-1.5 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
          >
            {MODULE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt || "Select Module 2..."}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-600">Priority</label>
          <select
            name="priority"
            value={formData.priority}
            onChange={handleChange}
            className="w-full border rounded text-sm px-2 py-1.5 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
          >
            <option value="H">High</option>
            <option value="M">Medium</option>
            <option value="L">Low</option>
            <option value="C">Critical</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-600">Status</label>
          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
            className="w-full border rounded text-sm px-2 py-1.5 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt || "Select Status..."}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-600">Start Date</label>
          <input
            type="date"
            name="startDate"
            value={formData.startDate}
            onChange={handleChange}
            className="w-full border rounded text-sm px-2 py-1 focus:ring-1 focus:ring-blue-500 outline-none"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-600">End Date</label>
          <input
            type="date"
            name="endDate"
            value={formData.endDate}
            onChange={handleChange}
            className="w-full border rounded text-sm px-2 py-1 focus:ring-1 focus:ring-blue-500 outline-none"
          />
        </div>

        <div className="col-span-2 space-y-1">
          <label className="block text-xs font-semibold text-gray-600">Last Week Status</label>
          <select
            name="lastWeekStatus"
            value={formData.lastWeekStatus}
            onChange={handleChange}
            className="w-full border rounded text-sm px-2 py-1.5 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
          >
            {LAST_WEEK_STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt || "Select Last Week Status..."}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2 space-y-1">
          <label className="block text-xs font-semibold text-gray-600">Comments</label>
          <textarea
            name="comments"
            value={formData.comments}
            onChange={handleChange}
            rows={2}
            className="w-full border rounded text-sm px-2 py-1 focus:ring-1 focus:ring-blue-500 outline-none resize-none transition-all"
            placeholder="Add some notes..."
          />
        </div>
      </div>

      <div className="pt-2 flex flex-col space-y-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className={`w-full text-white font-semibold flex justify-center py-2.5 rounded shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-600
            ${saving ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'}
          `}
        >
          {saving ? 'Saving...' : 'Save to Google Sheets'}
        </button>

        {saveStatus === 'error' && (
          <div className="p-2 bg-red-50 text-red-700 border border-red-200 rounded text-center text-xs font-medium">
            Error saving data. Please check connection.
          </div>
        )}
      </div>

      {/* Toast Notification */}
      {saveStatus === 'success' && (
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2 animate-bounce">
          <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
          <span className="text-sm font-medium">Saved to Google Sheets!</span>
        </div>
      )}
    </div>
  );
}

export default App;
