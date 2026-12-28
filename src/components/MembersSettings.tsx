"use client";

import { ApiError, type Member, type PendingInvite } from "@smartfin-ai/sdk";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

import { field, FormError, MutationForm } from "@/components/MutationForm";
import { getBrowserApi } from "@/lib/api-client";
import { validInviteToken } from "@/lib/auth-return";

const roles = ["member", "viewer", "owner"] as const;

export function MembersSettings({ workspaceId, locale, timezone, members, invites, userId }: {
  workspaceId: string; locale: string; timezone: string; members: Member[]; invites?: PendingInvite[]; userId: string;
}) {
  const t = useTranslations("workspace");
  const common = useTranslations("p1");
  const privacy = useTranslations("privacy.notice");
  const format = useFormatter();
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
        email: field(data, "email"), role: field(data, "role") as Member["role"], locale: locale === "en" ? "en" : "he",
      }).catch((error: unknown) => {
        throw error instanceof ApiError && error.code === "conflict" ? new FormError(t("alreadyInvited")) : error;
      });
      const token = member.invite_token;
      if (validInviteToken(token)) {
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
    <ul className="sf-records">{members.filter((member) => member.status !== "invited").map((member) => <li className="sf-member" key={member.user_id}>
      <div className="sf-record-heading">
        <div><strong><bdi>{member.display_name || member.email}</bdi></strong>
          <p className="sf-muted">{t(`roles.${member.role}`)}</p>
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
    <h3 id="pending-invites">{t("pendingInvites")}</h3>
    {!invites ? <p className="sf-error" role="alert">{common("loadError")}</p> : !invites.length ? <p className="sf-muted">{t("noInvites")}</p>
      : <ul className="sf-records" aria-labelledby="pending-invites">{invites.map((invite) => <li className="sf-member" key={invite.id}>
        <div className="sf-record-heading">
          <div><strong><bdi>{invite.email}</bdi></strong>
            <p className="sf-muted">{t(`roles.${invite.role}`)} · {t("inviteExpires", {
              date: format.dateTime(new Date(invite.expires_at), { dateStyle: "medium", timeZone: timezone }),
            })}</p>
          </div>
          <MutationForm action={t("revokeInvite")} confirmation={t("confirmRevoke", { email: invite.email })} onSave={async () => {
            await getBrowserApi(locale).invites.revoke(workspaceId, invite.id);
            setLink("");
          }} />
        </div>
      </li>)}</ul>}
  </section>;
}
