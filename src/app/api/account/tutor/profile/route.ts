import { profileSchema } from "@/features/accounts/profile";
import { accountMutation } from "@/features/accounts/server/api";
import { changeOwnProfile } from "@/features/accounts/server/profile";

export const runtime = "nodejs";

/** A tutor changes their profile, or asks the team to. */
export async function PATCH(request: Request) {
  return accountMutation(request, {
    role: "tutor",
    schema: profileSchema,
    run: (input, account) => changeOwnProfile(account, input),
  });
}
