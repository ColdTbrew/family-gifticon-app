import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { joinFamilyWithCodeFn, type FamilyActionState } from "@/server/families";
import { FormStatusAlert } from "@/components/form-status-alert";
import { SubmitButton } from "@/components/submit-button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function FamilyJoinForm() {
  const router = useRouter();
  const [state, setState] = useState<FamilyActionState>({ status: "idle", message: null });
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") {
      formRef.current?.reset();
    }
  }, [state.status]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      const formData = new FormData(event.currentTarget);
      const inviteCode = String(formData.get("inviteCode") ?? "");
      const result = await joinFamilyWithCodeFn({ data: { inviteCode } });
      setState(result);
      if (result.status === "success") await router.invalidate();
    } catch {
      setState({ status: "error", message: "가족 가입 중 오류가 발생했습니다." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>초대 코드로 참여</CardTitle>
          <CardDescription>가족 대표에게 받은 초대 코드를 입력하세요.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="invite-code">초대 코드</FieldLabel>
              <Input
                id="invite-code"
                name="inviteCode"
                placeholder="예: ABCD1234"
                className="font-mono uppercase tracking-widest"
                required
              />
            </Field>
            <FormStatusAlert status={state.status} message={state.message} />
          </FieldGroup>
        </CardContent>
        <CardFooter>
          <SubmitButton idleLabel="가족 참여하기" pendingLabel="참여 중..." pending={pending} />
        </CardFooter>
      </Card>
    </form>
  );
}
