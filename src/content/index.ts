console.log("Jira Scraper content script loaded.");

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    if (request.action === "SCRAPE_JIRA_DATA") {
        console.log("Received action to scrape Jira data");

        // Attempt to scrape details using placeholder selectors
        // the user will need to adjust these for their specific Jira instance

        const titleEl = document.querySelector('h1[data-testid="issue.views.issue-base.foundation.summary.heading"]');
        const ticketIdEl = document.querySelector('a[data-testid="issue.views.issue-base.foundation.breadcrumbs.current-issue.item"]');
        const statusEl = document.querySelector('span[data-testid="issue.field.status.common.ui.readonly.status-lozenge"]');
        // Using a generic selector, Jira varies a lot, User will replace this line
        const priorityEl = document.querySelector('img[src*="priority"]');

        const rawTitle = titleEl ? titleEl.textContent?.trim() || "" : "";
        const ticketId = ticketIdEl ? ticketIdEl.textContent?.trim() || "" : "";
        const ticketIdUrl = ticketId ? `https://bigtincan.atlassian.net/browse/${ticketId}` : "";
        const rawStatus = statusEl ? statusEl.textContent?.trim() || "" : "";

        let mappedPriority: 'H' | 'M' | 'L' | 'C' = 'M';
        if (priorityEl) {
            const altText = priorityEl.getAttribute('alt')?.toLowerCase() || "";
            if (altText.includes('high')) mappedPriority = 'H';
            else if (altText.includes('highest')) mappedPriority = 'C';
            else if (altText.includes('lowest') || altText.includes('low')) mappedPriority = 'L';
        }

        let mappedStatus: 'Not Started' | 'In Progress' | 'Done' | 'Blocked' = 'Not Started';
        const s = rawStatus.toLowerCase();
        if (s.includes('progress') || s.includes('doing') || s.includes('review')) mappedStatus = 'In Progress';
        else if (s.includes('done') || s.includes('resolved') || s.includes('closed')) mappedStatus = 'Done';
        else if (s.includes('block')) mappedStatus = 'Blocked';

        // Calculate Week Number
        const now = new Date();
        const start = new Date(now.getFullYear(), 0, 1);
        const diff = (now.getTime() - start.getTime()) + ((start.getTimezoneOffset() - now.getTimezoneOffset()) * 60000);
        const oneWeek = 1000 * 60 * 60 * 24 * 7;
        const week = Math.ceil(diff / oneWeek).toString();

        // Calculate Today's Date
        const today = now.toISOString().split('T')[0];

        const scrapedData = {
            week,
            teamMember: "Pravin Nalawade",
            ticketId,
            module1: "",
            module2: "",
            taskId: ticketIdUrl,
            taskDescription: rawTitle,
            priority: mappedPriority,
            startDate: today,
            endDate: today,
            status: mappedStatus,
            comments: "",
            lastWeekStatus: ""
        };

        sendResponse({ success: true, data: scrapedData });
    }

    // Required for async sendResponse
    return true;
});
