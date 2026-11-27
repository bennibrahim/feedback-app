"use client";

// Sign-up step 2: the café name and its branches. Shown on the dashboard
// until the owner has set up their café.
import { useActionState } from "react";
import {
  buttonClass,
  errorClass,
  inputClass,
  labelClass,
} from "@/app/form-styles";
import { MAX_BRANCHES } from "@/lib/validation";
import { setUpBusiness, type SetupState } from "./actions";

const initialState: SetupState = { error: null, businessName: "", branchNames: "" };

export function SetupForm() {
  // useActionState runs the server action on submit, and gives back its
  // result (an error message) plus whether it's still running.
  const [state, formAction, pending] = useActionState(setUpBusiness, initialState);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="businessName" className={labelClass}>
          Café name
        </label>
        <input
          id="businessName"
          name="businessName"
          required
          maxLength={100}
          defaultValue={state.businessName}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="branchNames" className={labelClass}>
          Branches{" "}
          <span className="font-normal text-stone-500">
            (one per line, up to {MAX_BRANCHES})
          </span>
        </label>
        <textarea
          id="branchNames"
          name="branchNames"
          required
          rows={4}
          placeholder={"Downtown\nHarbour\nOld Town"}
          defaultValue={state.branchNames}
          className={`${inputClass} resize-none`}
        />
      </div>

      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Saving…" : "Create my café"}
      </button>
      {state.error && (
        <p role="alert" className={errorClass}>
          {state.error}
        </p>
      )}
    </form>
  );
}
