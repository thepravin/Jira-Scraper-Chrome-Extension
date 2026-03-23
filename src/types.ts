export interface JiraTicketData {
    week: string;
    teamMember: string;
    ticketId: string;
    ticketNumber: string;
    module1: string;
    module2: string;
    taskId: string;
    taskDescription: string;
    priority: 'H' | 'M' | 'L' | 'C';
    startDate: string;
    endDate: string;
    status: string;
    comments: string;
    lastWeekStatus: string;
}
