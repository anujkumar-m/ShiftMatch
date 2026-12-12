export const workspaces = {
  worker: {
    label: 'Worker', title: 'Your work, all in one place.', subtitle: 'Find your next opportunity and keep track of the work that matters.',
    navigation: ['Dashboard','My Profile','Find Jobs','Saved Jobs','My Applications','Availability','Upcoming Shifts','Attendance','Earnings','Reviews','Messages','Notifications','Settings'],
    metrics: [['Applications','12','Sent to opportunities'],['Shortlisted','4','Employers interested'],['Upcoming shifts','2','Coming up soon'],['Pending payments','₹4,800','Awaiting payment']],
    activity: [['Restaurant Team Member','The Daily Table','Shortlisted','12 Dec'],['Delivery Partner','Swift Logistics','Applied','10 Dec'],['Warehouse Associate','Northstar Supply','Interview','08 Dec']],
  },
  employer: {
    label: 'Employer', title: 'Find great people for great work.', subtitle: 'Manage opportunities, applications and shifts from one place.',
    navigation: ['Dashboard','Business Profile','Verification','Post a Job','Manage Jobs','Applicants','Shortlisted Candidates','Interviews','Shift Management','Attendance','Payment Records','Messages','Notifications','Settings'],
    metrics: [['Jobs posted','8','Across all listings'],['Active jobs','3','Currently accepting'],['Applicants','26','Across active jobs'],['Upcoming interviews','4','Scheduled this week']],
    activity: [['Restaurant Team Member','The Daily Table','Published','12 applicants'],['Weekend Service Associate','The Daily Table','Published','8 applicants'],['Kitchen Assistant','The Daily Table','Draft','Not published']],
  },
  admin: {
    label: 'Administrator', title: 'A clearer view of your marketplace.', subtitle: 'Review platform activity and support a more trusted community.',
    navigation: ['Dashboard','User Management','Employer Management','Verification Requests','Job Management','Category Management','Reports','Disputes','Reviews','Analytics','Settings'],
    metrics: [['Total users','2,480','Workers and employers'],['Active jobs','384','Across all categories'],['Applications','1,260','On the marketplace'],['Pending reviews','18','Verification requests']],
    activity: [['Business evidence','The Daily Table','In review','Today'],['Reported listing','Delivery Partner','Open','Yesterday'],['New employer','BrightFix Services','Contact verified','10 Dec']],
  },
}

export const tables = {
  worker: {
    'My Applications': { columns: ['Opportunity','Employer','Applied','Status'], rows: [['Restaurant Team Member','The Daily Table','12 Dec 2026','Shortlisted'],['Delivery Partner','Swift Logistics','10 Dec 2026','Applied'],['Warehouse Associate','Northstar Supply','08 Dec 2026','Interview']], actions: ['View timeline','Withdraw'] },
    'Upcoming Shifts': { columns: ['Opportunity','Date','Time','Location','Pay','Status'], rows: [['Restaurant Team Member','18 Dec 2026','9:00 – 17:00','Bandra, Mumbai','₹800','Confirmed'],['Warehouse Associate','21 Dec 2026','8:00 – 16:00','Thane, Mumbai','₹750','Confirmed']], actions: ['View details'] },
    'Attendance': { columns: ['Shift','Date','Check-in','Check-out','Status'], rows: [['Restaurant Team Member','18 Dec 2026','—','—','Upcoming'],['Retail Associate','02 Dec 2026','9:02','17:04','Confirmed']], actions: ['Check in','Check out'] },
    'Earnings': { columns: ['Opportunity','Employer','Work date','Amount','Status'], rows: [['Retail Associate','Everyday Market','02 Dec 2026','₹800','Paid'],['Warehouse Associate','Northstar Supply','28 Nov 2026','₹750','Pending']], actions: ['View details'] },
    'Reviews': { columns: ['From','Engagement','Rating','Feedback'], rows: [['Everyday Market','Retail Associate','5 / 5','Reliable and professional'],['Northstar Supply','Warehouse Associate','4 / 5','Great team member']], actions: ['View review'] },
    'Notifications': { columns: ['Update','Details','Date','Status'], rows: [['Application update','The Daily Table shortlisted your application','12 Dec','Unread'],['Shift reminder','Your shift is coming up soon','11 Dec','Read'],['New message','You have a new message from an employer','10 Dec','Read']], actions: ['Mark as read'] },
  },
  employer: {
    'Manage Jobs': { columns: ['Job title','Category','Applicants','Posted','Status'], rows: [['Restaurant Team Member','Hotel & Restaurant','12','12 Dec','Published'],['Weekend Service Associate','Hotel & Restaurant','8','06 Dec','Published'],['Kitchen Assistant','Hotel & Restaurant','0','04 Dec','Draft']], actions: ['View details','Edit','Pause','Mark filled'] },
    'Applicants': { columns: ['Candidate','Opportunity','Experience','Applied','Status'], rows: [['Aarav S.','Restaurant Team Member','2 years','12 Dec','Applied'],['Priya M.','Weekend Service Associate','1 year','11 Dec','Shortlisted'],['Rohan K.','Restaurant Team Member','3 years','09 Dec','Interview']], actions: ['View profile','Shortlist','Schedule interview'] },
    'Shortlisted Candidates': { columns: ['Candidate','Opportunity','Experience','Status'], rows: [['Priya M.','Weekend Service Associate','1 year','Shortlisted'],['Rohan K.','Restaurant Team Member','3 years','Interview']], actions: ['View profile','Schedule interview'] },
    'Interviews': { columns: ['Candidate','Opportunity','Date','Method','Status'], rows: [['Rohan K.','Restaurant Team Member','17 Dec, 11:00','In person','Scheduled'],['Priya M.','Weekend Service Associate','19 Dec, 15:00','Phone','Scheduled']], actions: ['View details','Reschedule','Cancel'] },
    'Shift Management': { columns: ['Worker','Opportunity','Date','Time','Pay','Status'], rows: [['Priya M.','Weekend Service Associate','18 Dec','9:00 – 17:00','₹800','Confirmed'],['Aarav S.','Restaurant Team Member','21 Dec','10:00 – 18:00','₹750','Confirmed']], actions: ['View details','Request replacement'] },
    'Attendance': { columns: ['Worker','Opportunity','Check-in','Check-out','Status'], rows: [['Priya M.','Weekend Service Associate','9:02','17:00','Pending confirmation'],['Aarav S.','Restaurant Team Member','—','—','Upcoming']], actions: ['Confirm attendance'] },
    'Payment Records': { columns: ['Worker','Opportunity','Amount','Work date','Status'], rows: [['Priya M.','Weekend Service Associate','₹800','10 Dec','Pending'],['Aarav S.','Restaurant Team Member','₹750','08 Dec','Paid']], actions: ['View details'] },
    'Notifications': { columns: ['Update','Details','Date','Status'], rows: [['New applicant','A worker applied to your listing','12 Dec','Unread'],['Verification update','Your evidence is being reviewed','10 Dec','Read']], actions: ['Mark as read'] },
  },
  admin: {
    'User Management': { columns: ['User','Role','Location','Joined','Status'], rows: [['Aarav S.','Worker','Mumbai','12 Dec 2026','Active'],['Priya M.','Worker','Mumbai','10 Dec 2026','Active'],['The Daily Table','Employer','Mumbai','08 Dec 2026','Active']], actions: ['View details','Suspend'] },
    'Employer Management': { columns: ['Employer','Type','Location','Verification','Status'], rows: [['The Daily Table','Restaurant','Mumbai','In review','Active'],['BrightFix Services','Company','Mumbai','Contact verified','Active']], actions: ['View details'] },
    'Verification Requests': { columns: ['Employer','Verification type','Submitted','Status'], rows: [['The Daily Table','Business evidence','12 Dec 2026','In review'],['BrightFix Services','Identity','10 Dec 2026','Pending']], actions: ['Review request','Approve','Request information'] },
    'Job Management': { columns: ['Opportunity','Employer','Category','Location','Status'], rows: [['Restaurant Team Member','The Daily Table','Hotel & Restaurant','Mumbai','Published'],['Delivery Partner','Swift Logistics','Driving & Transport','Mumbai','Published']], actions: ['View details','Flag','Suspend'] },
    'Category Management': { columns: ['Category','Description','Status'], rows: [['Driving & Transport','Driving, delivery and transport','Active'],['Hotel & Restaurant','Food service and hospitality','Active'],['Electrical & Repair','Electrical work and repairs','Active']], actions: ['Edit','Deactivate'] },
    'Reports': { columns: ['Report','Reason','Submitted','Status'], rows: [['Listing report','Misleading salary details','12 Dec 2026','Open'],['User report','Unsafe working conditions','09 Dec 2026','In review']], actions: ['View report','Update status'] },
    'Disputes': { columns: ['Reference','Issue','Related engagement','Status'], rows: [['DSP-104','Payment record','Retail Associate','Open'],['DSP-103','Attendance','Warehouse Associate','In review']], actions: ['View dispute','Update status'] },
    'Reviews': { columns: ['Review','Engagement','Submitted','Status'], rows: [['Reported review','Retail Associate','11 Dec','In review'],['Employer feedback','Warehouse Associate','08 Dec','Published']], actions: ['View review','Moderate'] },
  },
}

export const sampleTrend = [{ month:'Jul', jobs:32, applications:58, registrations:42, shifts:21 },{ month:'Aug', jobs:45, applications:76, registrations:54, shifts:31 },{ month:'Sep', jobs:42, applications:83, registrations:63, shifts:38 },{ month:'Oct', jobs:58, applications:104, registrations:78, shifts:45 },{ month:'Nov', jobs:66, applications:126, registrations:94, shifts:57 },{ month:'Dec', jobs:78, applications:148, registrations:110, shifts:72 }]
export const sampleCategories = [{name:'Hospitality', value:42}, {name:'Driving', value:35}, {name:'Retail', value:27}, {name:'Repairs', value:18}]
export const sampleLocations = [{name:'Mumbai', value:72}, {name:'Thane', value:38}, {name:'Pune', value:32}]
export const sampleVerification = [{name:'Contact', value:45}, {name:'Identity', value:28}, {name:'Business', value:18}, {name:'Pending', value:9}]
