# Analytics tracking plan (GA4)

Properties: production `G-RNC242FSLM` (mblpfin.com), staging `G-DL2CT5QPK4` (every other host). Nothing is sent from localhost.

**Never sent:** amounts (ranges only), descriptions, notes, names, phone numbers, emails, wallet or account names, typed text. Exception: `category` on `entry_saved` is the category's name, which a user can create.

## Every page and screen

| Event | When | Parameters |
|---|---|---|
| `page_view` | Automatic (GA Enhanced measurement) | page location |
| `app_screen` | A signed-in screen or tab appears | `screen_name`: dashboard, transactions_all, transactions_rec, wallets_purpose, wallets_acct, wallet_detail, analytics, settings_profile, settings_export, settings_categories, settings_paid, settings_account and so on |
| `sheet_open` | A panel opens | `sheet_name`: entry_form, entry_detail, delete_confirm, wallet_form, account_form, category_form, label_form, recurring_form, balance_check, delete_wallet, category_detail, other; `screen_name` |
| `section_view` | A website section is half visible | `section_name` |

## Every interaction

| Event | When | Parameters |
|---|---|---|
| `ui_click` | Any button or link, app and website | `control`, `control_value`, `screen_name`, `sheet_name`, `section_name`, `link_url` |
| `ui_change` | A field or dropdown in the app is changed (the value is not sent) | `control`, `screen_name`, `sheet_name` |
| `form_error` | The app shows a validation message | `sheet_name`, `field` |
| `action_failed` | A save, voice parse, export or login step fails | `action` |

`control` is the element's id or its `data-` name in the app (for example `add`, `fSave`, `per`), and the visible wording on the website.

## Product events

| Event | Parameters |
|---|---|
| `otp_requested`, `otp_failed`, `login`, `sign_up` | `method`, `error_type` |
| `onboarding_begin`, `onboarding_complete` | `has_username` |
| `add_entry_click` | `cta_location` |
| `entry_saved` | `entry_type`, `category`, `wallet_id`, `amount_bucket` |
| `entry_updated`, `balance_adjusted` | `entry_type` |
| `entry_deleted`, `balance_confirmed`, `sign_out`, `whatsapp_disconnected`, `delete_account_click`, `profile_save_click`, `label_create_click`, `ai_insight_view` | none |
| `voice_entry_parsed` | `success`, `mode` |
| `export_downloaded` | `kind` |
| `wallet_saved` | `is_new`, `wallet_group` |
| `account_saved` | `is_new`, `account_kind` |
| `category_add` | `entry_type` |
| `recurring_added`, `recurring_toggled` | `entry_type`, `is_on` |
| `new_wallet_click`, `wallet_card_click`, `transaction_click` | `cta_location`, `wallet_id`, `transaction_id`, `source` |
| `wallet_filter_change`, `date_nav_click`, `period_toggle` | `wallet_id`, `direction`, `period`, `view_type` |
| `cta_click`, `login_click`, `nav_click`, `video_click`, `blog_card_click`, `play_store_click`, `faq_expand`, `article_read_complete` | `cta_name`, `cta_location`, `link_name`, `video_title`, `article_slug`, `question_id` |

## One-time setup in GA (do this on both properties)

GA only reports a parameter after it is registered, and registration does not apply to past data.

1. **Admin → Data display → Custom definitions → Create custom dimension** (scope: Event) for:
   `screen_name`, `sheet_name`, `control`, `control_value`, `section_name`, `link_url`, `field`, `action`, `entry_type`, `category`, `amount_bucket`, `cta_name`, `cta_location`, `link_name`, `video_title`, `article_slug`, `question_id`, `success`, `mode`, `kind`, `direction`, `period`, `view_type`, `source`, `is_new`, `is_on`, `wallet_group`, `account_kind`, `error_type`, `method`.
   Leave out `wallet_id` and `transaction_id`: they have too many values for GA reports. Use BigQuery for them.
2. **Admin → Data collection and modification → Data retention:** set to 14 months (the default is 2).
3. **Admin → Data streams → Enhanced measurement:** on, including "Page changes based on browser history events".
4. **Admin → Product links → BigQuery links:** link with daily export, to keep every raw event and query anything later.
5. **Admin → Events:** mark `sign_up` and `entry_saved` as key events.

## Adding a new screen or button

Buttons and links are picked up by `ui_click` with no extra code. A new panel needs a line in `sheetName()` (`components/tracker/newui/analytics.ts`), and a new kind of save needs an `after(...)` line there.
