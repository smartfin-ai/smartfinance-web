"use client";

import type { Member } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { field, MutationForm } from "@/components/MutationForm";
import { getBrowserApi } from "@/lib/api-client";
import { validInviteToken } from "@/lib/auth-return";

const roles = ["member", "viewer", "owner"] as const;

export function MembersSettings({ workspaceId, locale, members, userId }: {
  workspaceId: string; locale: string; members: Member[]; userId: string;
}) {
  const t = useTranslations("workspace");
  const common = useTranslations("p1");
  const privacy = useTranslations("privacy.notice");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [missingLink, setMissingLink] = useState(false);
  return <section className="sf-card sf-panel">
    <h2>{t("members")}</h2>
    <MutationForm action={t("invite")} reset onSave={async (data) => {
      setLink("");
      setCopied(false);
      setMissingLink(false);
      const member = await getBrowserApi(locale).members.invite(workspaceId, {
        email: field(data, "email"), role: field(data, "role") as Member["role"],
      });
      const token = "invite_token" in member ? member.invite_token : undefined;
      if (typeof token === "string" && validInviteToken(token)) {
        setLink(`${window.location.origin}/${locale}/invite/${token}`);
      } else {
        setMissingLink(true);
      }
    }}>
      <label>{t("inviteEmail")}<input name="email" type="email" required dir="ltr" aria-describedby="invite-privacy" /></label>
      <small className="sf-muted" id="invite-privacy">{privacy("invite")}</small>
      <label>{t("role")}<select name="role">{roles.map((role) => <option key={role} value={role}>{t(`roles.${role}`)}</option>)}</select></label>
    </MutationForm>
    {link && <div className="sf-form sf-stack">
      <label>{t("inviteLink")}<input readOnly dir="ltr" value={link} onFocus={(event) => event.target.select()} /></label>
      <button className="sf-button sf-button--ghost" type="button" onClick={() => {
        void navigator.clipboard.writeText(link).then(() => setCopied(true), () => setCopied(false));
      }}>{t("copyLink")}</button>
      <p role="status">{copied && t("copied")}</p>
    </div>}
    {missingLink && <p className="sf-muted" role="status">{t("linkUnavailable")}</p>}
    <ul className="sf-records">{members.map((member) => <li className="sf-member" key={member.user_id}>
      <div className="sf-record-heading">
        <div><strong><bdi>{member.display_name || member.email}</bdi></strong>
          <p className="sf-muted">{t(`roles.${member.role}`)}{member.status === "invited" && ` · ${t("invited")}`}</p>
        </div>
      </div>
      {member.status === "active" && member.user_id !== userId && <details className="sf-editor">
        <summary>{common("edit")}<span className="sf-sr-only"> {member.display_name || member.email}</span></summary>
        <MutationForm key={member.role} action={common("save")} onSave={(data) =>
          getBrowserApi(locale).members.updateRole(workspaceId, member.user_id, field(data, "role") as Member["role"])
        }>
          <label>{t("role")}<select name="role" defaultValue={member.role}>
            {roles.map((role) => <option key={role} value={role}>{t(`roles.${role}`)}</option>)}
          </select></label>
        </MutationForm>
        <MutationForm action={t("removeMember")} confirmation={t("confirmRemove", { email: member.email })}
          onSave={() => getBrowserApi(locale).members.remove(workspaceId, member.user_id)} />
      </details>}
    </li>)}</ul>
  </section>;
}
