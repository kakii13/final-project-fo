export const categories = [
  'Personal Data Sheet', 'Syllabi', 'Class Records', 'Grading Sheets',
  'Accomplishment Reports', 'Exams (Midterm and Final)', 'Quizzes and Tests',
  'Table of Specifications', 'Rubrics', 'Sample Student Projects',
  'Instructional Materials', 'PRC License', 'Trainings and Seminars',
  'Research Projects', 'Extension Projects', 'Documentation',
  'Membership in Organization',
]

export const portfolioFileTypes: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
}

export const maxPortfolioFileSize = 2 * 1024 * 1024 * 1024
export const ranks = ['Instructor I', 'Instructor II', 'Instructor III', 'Assistant Professor I', 'Assistant Professor II', 'Associate Professor I', 'Professor I']
export const departments = ['Arts and Sciences', 'Education', 'Engineering and Technology', 'Business and Management']
