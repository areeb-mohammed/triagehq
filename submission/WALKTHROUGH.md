# IssueSteward walkthrough

[Watch the narrated demo](IssueSteward.mp4) or [open the fixture demo](https://ornate-valkyrie-cc6959.netlify.app). The video uses recorded React test states, close-ups and synthetic narration. All actions operate on fixtures. The three integration checks use mock responses. No live issue, model request or virtual machine is involved.

### 00:00 IssueSteward

IssueSteward helps open source maintainers triage GitHub issues. Let’s follow one report from diagnosis to undo.

### 00:06 Load two repositories

Nine sample issues generate twenty eight proposals. Nothing changes on GitHub when the queue loads.

### 00:13 Diagnose a vague bug

The export freezes. Medium severity is advisory. The draft asks for both versions, reproduction steps and the full error text.

### 00:21 Check for duplicates

Five matching title words connect this crash to two reports. One comes from a different repository.

### 00:27 Find related work

Related work also surfaces an earlier pull request about pagination. Its lower overlap makes it a lead, not a duplicate.

### 00:35 Learn from past decisions

Closed examples pair greetings with maintainer decisions. For feature requests, the team wants shortcuts to stay optional.

### 00:42 Classify a feature request

That decision appears in the search shortcut reply, alongside the proposed feature label and a related pull request.

### 00:48 Suggest a first contribution

This small typo names a file and has no security or breaking change flags. The good first issue label still needs approval.

### 00:56 Spot inactivity

The sidebar report has been quiet for forty five days. That's past the configured thirty day threshold.

### 01:02 Review a stale nudge

The proposed comment asks whether the problem persists. I can decline it. The agent never closes the issue.

### 01:09 Approve one change

Back on the export report, I approve just the bug label. The other proposals remain pending.

### 01:15 Check the result

The queue drops to twenty seven. Undo is now available for the simulated label change.

### 01:20 Edit without sending

I add a request for a sample file. The comparison shows both versions. Saving the edit keeps the reply in review.

### 01:28 Reject and undo

I reject the extra label, then undo the one I approved.

### 01:32 Inspect the audit trail

Read from the bottom up. Approval and execution are separate events. Editing, rejecting and undoing each leave a record.

### 01:39 Generate a weekly digest

The digest counts new reports, inactive issues, possible duplicates and proposals still awaiting review.

### 01:45 Draft release notes

The changelog groups changes by type. Follow each entry to its issue and pull request.

### 01:51 Ask about the queue

Chat counts twenty six pending actions. Fifteen are label changes.

### 01:56 Answer from the docs

The test command comes from the contributing guide. When I ask about deployment, the assistant says the docs don’t cover it.

### 02:03 Propose a follow-up

Chat lists the repositories and proposes a follow up for the shortcut request.

### 02:08 Return to the queue

Here’s that nudge, waiting for review. Chat cannot send it.

### 02:12 Inspect a reproduction case

This report includes JavaScript. The hosted demo disables code execution. BoxLite requires a supported local machine.

### 02:20 BoxLite output handling

This test substitutes a simulated runner. It verifies approval and saves standard output, errors and exit status. No virtual machine ran.

### 02:29 Groq drafting and fallback

A simulated Groq response keeps the required fields. If details disappear or the connection fails, the template takes over.

### 02:37 GitHub approval and undo

Here are real Octokit requests intercepted by a test. Approval adds the label. Undo removes it. No live issue was changed.

### 02:45 Try the fixture demo

Open issue two eighty four and review the evidence yourself. You can try every decision without connecting a GitHub account.
