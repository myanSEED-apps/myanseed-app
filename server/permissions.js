export const roles = Object.freeze({
  ADMIN: "admin",
  TRAINER: "trainer",
  STAFF: "staff",
  TRAINEE: "trainee",
});

export const isCoordinator = (user) => user?.role === roles.ADMIN;
export const isTrainer = (user) => user?.role === roles.TRAINER;
export const isStaff = (user) => user?.role === roles.STAFF;
export const isTrainee = (user) => user?.role === roles.TRAINEE;

export const assignmentPredicate = (user, alias = "p") => {
  if (isCoordinator(user)) return "true";
  if (isTrainer(user))
    return `exists (select 1 from program_trainers assigned_pt where assigned_pt.program_id = ${alias}.id and assigned_pt.trainer_id = $USER_ID)`;
  if (isStaff(user))
    return `exists (select 1 from program_staff assigned_ps where assigned_ps.program_id = ${alias}.id and assigned_ps.staff_id = $USER_ID)`;
  return "false";
};
