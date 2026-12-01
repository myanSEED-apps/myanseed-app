export function getPaidProgramAmount(program) {
  return Number(program?.price_points || 0);
}

export function isPaidProgram(program) {
  return program?.program_type === "paid" && getPaidProgramAmount(program) > 0;
}

export function needsPaidProgramPayment(program, application) {
  return (
    isPaidProgram(program) &&
    application &&
    ["Approved", "Accepted", "Enrolled"].includes(application.status) &&
    !application.paid_at
  );
}

export async function payForProgram(
  applicationId,
  points,
  password,
  programId,
) {
  const response = await fetch(
    `/api/applications/${applicationId || "current"}/pay`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points, password, programId }),
    },
  );
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 404 && body.error === "Application not found")
      throw new Error(
        "This application was removed or is no longer available. Return to Explore and apply again.",
      );
    throw new Error(body.error || "Could not pay for program");
  }
  return body;
}
