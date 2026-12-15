import express  from 'express'   
import { adminLogin, deanLogin, directorLogin, accountsLogin, getAllTeacher } from "../controller/teacherconroller.js"
import { adminAuth } from '../middelware/adminAuth.js';
import { updateTeacherPassword, updateStudentPassword, updateStaffPassword,assignHOD } from '../controller/admincontroller.js';
import { changeSemesterorSection, changeStudentSection, removeSubjectFromSection } from '../controller/sectioncontroller.js';
 

import { sendEmail, sendEmailStudent } from '../config/resend.js';

const adminRouter = express.Router()

adminRouter.post('/loginAdmin',adminLogin);
adminRouter.post('/loginDean',deanLogin);
adminRouter.post('/loginDirector',directorLogin);
adminRouter.post('/loginAccounts',accountsLogin);
adminRouter.get('/getAllTeacher',adminAuth,getAllTeacher);
adminRouter.put('/updateTeacherPassword',adminAuth, updateTeacherPassword);
adminRouter.put('/updateStudentPassword',adminAuth, updateStudentPassword);
adminRouter.put('/updateStaffPassword',adminAuth, updateStaffPassword);
adminRouter.put('/updateSectionorSemester',adminAuth, changeSemesterorSection);
 
adminRouter.put('/changeStudentSection',adminAuth,changeStudentSection)
adminRouter.post('/removeSubject',adminAuth,removeSubjectFromSection)
adminRouter.post('/assignHOD', adminAuth, assignHOD);

export {adminRouter}
