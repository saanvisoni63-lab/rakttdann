#!/usr/bin/env bash
# End-to-end smoke test for the BloodBridge REST API.
# Start the server first: npm run dev
set -u
API="${API:-http://localhost:5001/api}"
PASS=0; FAIL=0

json_value() { python3 -c "import json,sys; d=json.load(sys.stdin); print($1)" 2>/dev/null || echo ""; }
payload() { python3 -c 'import json,sys; print(json.dumps(dict(zip(sys.argv[1::2], sys.argv[2::2]))))' "$@"; }
check() {
  if [ "$2" = "$3" ]; then echo "  PASS  $1 ($3)"; PASS=$((PASS+1));
  else echo "  FAIL  $1 expected $2 got $3"; FAIL=$((FAIL+1)); fi
}
code() { curl -s -o /tmp/bb-resp.json -w '%{http_code}' "$@"; }

echo "── Health & public data ──────────────────────────────────────────"
check "health" 200 "$(code "http://localhost:5001/health")"
check "stats" 200 "$(code "$API/stats")"
check "donor search" 200 "$(code "$API/donors?bloodGroup=O%2B&availability=true&limit=4")"
check "recent donors" 200 "$(code "$API/donors/recent")"
check "public requests" 200 "$(code "$API/requests/public?limit=2")"
check "validation rejects bad PIN" 400 "$(code "$API/donors?pincode=abc")"

echo "── Registration & authentication ─────────────────────────────────"
EMAIL="smoke$(date +%s)$$@example.in"
PHONE="9$(printf '%09d' $(($(date +%s) % 1000000000)))"
BODY=$(payload name 'Smoke Tester' email "$EMAIL" phone "$PHONE" password 'Test@1234' role requester)
check "register requester" 201 "$(code -X POST "$API/auth/register" -H 'Content-Type: application/json' --data-binary "$BODY")"
BODY=$(payload email "$EMAIL" password 'Test@1234')
check "login" 200 "$(code -X POST "$API/auth/login" -H 'Content-Type: application/json' --data-binary "$BODY")"
TOKEN=$(cat /tmp/bb-resp.json | json_value "d.get('token','')")
BODY=$(payload email "$EMAIL" password 'Wrong@1234')
check "wrong password rejected" 401 "$(code -X POST "$API/auth/login" -H 'Content-Type: application/json' --data-binary "$BODY")"
check "authenticated me" 200 "$(code "$API/auth/me" -H "Authorization: Bearer $TOKEN")"
check "protected request list" 200 "$(code "$API/requests" -H "Authorization: Bearer $TOKEN")"
check "anonymous dashboard blocked" 401 "$(code "$API/admin/dashboard")"

echo "── Blood requests ────────────────────────────────────────────────"
BODY=$(payload patientName 'Smoke Patient' bloodGroup 'O+' unitsRequired 2 hospitalName 'Test Hospital' city 'New Delhi' state 'Delhi' pincode '110001' requiredDate "$(date +%Y-%m-%d)" contactPerson 'Smoke Tester' contactNumber "$PHONE" emergencyLevel urgent)
check "create blood request" 201 "$(code -X POST "$API/requests" -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" --data-binary "$BODY")"
TRACK_ID=$(cat /tmp/bb-resp.json | json_value "d.get('trackingId','')")
echo "  Tracking ID: $TRACK_ID"
TRACK_CODE=$(code "$API/requests/track/$TRACK_ID")
check "public tracking" 200 "$TRACK_CODE"
if [ "$TRACK_CODE" = 200 ]; then
  if grep -q 'contactNumber\|contactPerson' /tmp/bb-resp.json; then echo "  FAIL  tracking leaks contact details"; FAIL=$((FAIL+1)); else echo "  PASS  tracking hides contact details"; PASS=$((PASS+1)); fi
else
  echo "  FAIL  tracking hides contact details (no valid response)"; FAIL=$((FAIL+1))
fi
check "requester cannot access admin" 403 "$(code "$API/admin/dashboard" -H "Authorization: Bearer $TOKEN")"

echo "── Community stories ─────────────────────────────────────────────"
STORY_QUOTE="Smoke story $(date +%s): volunteering as a donor was a smooth and reassuring experience."
BODY=$(payload quote "$STORY_QUOTE")
check "submit testimonial" 201 "$(code -X POST "$API/testimonials" -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" --data-binary "$BODY")"
STORY_ID=$(cat /tmp/bb-resp.json | json_value "d.get('testimonial',{}).get('id','')")
check "my testimonials" 200 "$(code "$API/testimonials/mine" -H "Authorization: Bearer $TOKEN")"
BODY=$(payload quote 'Too short')
check "short testimonial rejected" 400 "$(code -X POST "$API/testimonials" -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" --data-binary "$BODY")"
check "public testimonials" 200 "$(code "$API/testimonials?limit=5")"
if grep -q "$STORY_QUOTE" /tmp/bb-resp.json; then echo "  FAIL  pending story leaked publicly"; FAIL=$((FAIL+1)); else echo "  PASS  pending story hidden publicly"; PASS=$((PASS+1)); fi

echo "── Admin role protection ─────────────────────────────────────────"
BODY=$(payload email "${ADMIN_EMAIL:-admin@bloodbridge.dev}" password "${ADMIN_PASSWORD:-Admin@12345}")
check "admin login" 200 "$(code -X POST "$API/auth/login" -H 'Content-Type: application/json' --data-binary "$BODY")"
ADMIN_TOKEN=$(cat /tmp/bb-resp.json | json_value "d.get('token','')")
check "admin dashboard" 200 "$(code "$API/admin/dashboard" -H "Authorization: Bearer $ADMIN_TOKEN")"
if grep -q 'pendingTestimonials' /tmp/bb-resp.json; then echo "  PASS  dashboard has pending story count"; PASS=$((PASS+1)); else echo "  FAIL  dashboard missing pending story count"; FAIL=$((FAIL+1)); fi
check "admin users list" 200 "$(code "$API/admin/users?limit=5" -H "Authorization: Bearer $ADMIN_TOKEN")"
check "admin CSV export" 200 "$(code "$API/admin/export?type=donors" -H "Authorization: Bearer $ADMIN_TOKEN")"

echo "── Testimonial moderation ────────────────────────────────────────"
check "admin testimonials list" 200 "$(code "$API/admin/testimonials?status=pending&limit=5" -H "Authorization: Bearer $ADMIN_TOKEN")"
if [ -z "$STORY_ID" ]; then
  STORY_ID=$(cat /tmp/bb-resp.json | json_value "d.get('results',[{}])[0].get('id','')")
fi
BODY=$(payload status approved)
check "invalid testimonial id rejected" 400 "$(code -X PATCH "$API/admin/testimonials/not-an-id" -H 'Content-Type: application/json' -H "Authorization: Bearer $ADMIN_TOKEN" --data-binary "$BODY")"
if [ -n "$STORY_ID" ]; then
  check "approve testimonial" 200 "$(code -X PATCH "$API/admin/testimonials/$STORY_ID" -H 'Content-Type: application/json' -H "Authorization: Bearer $ADMIN_TOKEN" --data-binary "$BODY")"
  check "public testimonials after approval" 200 "$(code "$API/testimonials?limit=20")"
  if grep -q "$STORY_QUOTE" /tmp/bb-resp.json; then echo "  PASS  approved story visible publicly"; PASS=$((PASS+1)); else echo "  FAIL  approved story not visible publicly"; FAIL=$((FAIL+1)); fi
else
  echo "  FAIL  approve testimonial (no story id)"; FAIL=$((FAIL+1))
fi

echo "── Password recovery ─────────────────────────────────────────────"
BODY=$(payload email "$EMAIL")
check "forgot password" 200 "$(code -X POST "$API/auth/forgot-password" -H 'Content-Type: application/json' --data-binary "$BODY")"
DEV_LINK=$(cat /tmp/bb-resp.json | json_value "d.get('devResetLink','')")
RESET_TOKEN=$(python3 -c "import urllib.parse as u,sys; print(u.parse_qs(u.urlparse(sys.argv[1]).query).get('token',[''])[0])" "$DEV_LINK" 2>/dev/null)
if [ -n "$RESET_TOKEN" ]; then
  BODY=$(payload token "$RESET_TOKEN" password 'NewPass@123')
  check "reset password" 200 "$(code -X POST "$API/auth/reset-password" -H 'Content-Type: application/json' --data-binary "$BODY")"
  check "reset token single-use" 400 "$(code -X POST "$API/auth/reset-password" -H 'Content-Type: application/json' --data-binary "$BODY")"
else
  echo "  SKIP  reset flow (SMTP configured or no dev token)"
fi

echo "── Contact form ──────────────────────────────────────────────────"
SUBJECT="Smoke enquiry $(date +%s)"
BODY=$(payload name 'Smoke Tester' email 'smoke@example.in' subject "$SUBJECT" message 'This is a smoke test message for the contact form.')
check "contact message" 201 "$(code -X POST "$API/contact" -H 'Content-Type: application/json' --data-binary "$BODY")"

echo "── Admin inbox ───────────────────────────────────────────────────"
ENC_SUBJECT=$(python3 -c "import urllib.parse as u,sys; print(u.quote(sys.argv[1]))" "$SUBJECT")
check "admin messages list" 200 "$(code "$API/admin/messages?search=$ENC_SUBJECT&limit=5" -H "Authorization: Bearer $ADMIN_TOKEN")"
if grep -q "$SUBJECT" /tmp/bb-resp.json; then echo "  PASS  message visible to admin"; PASS=$((PASS+1)); else echo "  FAIL  message not visible to admin"; FAIL=$((FAIL+1)); fi
MSG_ID=$(cat /tmp/bb-resp.json | json_value "d.get('results',[{}])[0].get('id','')")
if [ -n "$MSG_ID" ]; then
  check "mark message read" 200 "$(code -X PATCH "$API/admin/messages/$MSG_ID/read" -H "Authorization: Bearer $ADMIN_TOKEN")"
else
  echo "  FAIL  mark message read (no message id)"; FAIL=$((FAIL+1))
fi
check "admin dashboard after contact" 200 "$(code "$API/admin/dashboard" -H "Authorization: Bearer $ADMIN_TOKEN")"
UNREAD=$(cat /tmp/bb-resp.json | json_value "d.get('stats',{}).get('unreadMessages',0)")
if [ "${UNREAD:-0}" -ge 1 ] 2>/dev/null; then echo "  PASS  admin inbox updated"; PASS=$((PASS+1)); else echo "  FAIL  admin inbox not updated ($UNREAD)"; FAIL=$((FAIL+1)); fi

echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
