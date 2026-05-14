// Your Gemini API key (WARNING: putting it here exposes it to the browser)
var apiKey = "YOUR_GEMINI_API_KEY";
// Gemini API endpoint URL (the key is appended as a query parameter)
var apiUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + apiKey;

// Get the message list element (div#messages)
var messagesElement = document.getElementById("messages");
// Get the form element (form#chat-form)
var chatForm = document.getElementById("chat-form");
// Get the input element (input#user-input)
var messageInput = document.getElementById("user-input");

// Stop early if required elements are missing (helps debugging broken HTML)
if (!messagesElement || !chatForm || !messageInput) {
	// Print a clear message in the console
	console.error("Missing required elements: #messages, #chat-form, #user-input");
	// Throw an error to avoid running with null elements
	throw new Error("Missing UI elements");
}

// Add one message to the screen (role should be "user" or "bot")
function appendMessage(role, text) {
	// Create a div for the message
	var messageElement = document.createElement("div");
	// Set the CSS class for styling
	messageElement.className = role;
	// Set plain text (not HTML)
	messageElement.textContent = text;
	// Add it to the message list
	messagesElement.appendChild(messageElement);
	// Scroll to the bottom
	messagesElement.scrollTop = messagesElement.scrollHeight;
	// Return the element (useful for removing "loading" later)
	return messageElement;
}

// Handle form submission
chatForm.onsubmit = function (event) {
	// Prevent page reload
	event.preventDefault();

	// Read the user input
	var userText = messageInput.value;
	// Also read a trimmed version
	var userTextTrimmed = userText.trim();
	// Do nothing if it is empty
	if (userTextTrimmed === "") {
		// Exit early
		return;
	}

	// Show the user's message
	appendMessage("user", userTextTrimmed);
	// Clear the input
	messageInput.value = "";

	// Show a temporary loading message
	var loadingElement = appendMessage("bot", "...");

	// Build the request body object
	var requestBodyObject = {
		contents: [
			{
				parts: [
					{
						text: userTextTrimmed
					}
				]
			}
		]
	};

	// Call the API with fetch (Promise style)
	fetch(apiUrl, {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify(requestBodyObject)
	})
		// Parse JSON and keep the HTTP ok flag
		.then(function (response) {
			// Parse JSON first
			return response.json().then(function (result) {
				// Return both ok and the parsed result
				return {
					ok: response.ok,
					result: result
				};
			});
		})
		// Extract the reply text from the JSON
		.then(function (data) {
			// If HTTP status is not ok, find an error message
			if (data.ok !== true) {
				// Default message
				var apiErrorMessage = "API error";
				// Typical shape: { error: { message: "..." } }
				if (data.result && data.result.error && typeof data.result.error.message === "string") {
					// Use the server-provided message
					apiErrorMessage = data.result.error.message;
				}
				// Throw to jump to catch
				throw new Error(apiErrorMessage);
			}

			// Default reply if we cannot find one
			var replyText = "(no reply)";
			// Typical Gemini response: candidates[0].content.parts[0].text
			if (
				data.result &&
				data.result.candidates &&
				data.result.candidates[0] &&
				data.result.candidates[0].content &&
				data.result.candidates[0].content.parts &&
				data.result.candidates[0].content.parts[0] &&
				typeof data.result.candidates[0].content.parts[0].text === "string"
			) {
				// Use the text from the API
				replyText = data.result.candidates[0].content.parts[0].text;
			}

			// Remove loading message
			loadingElement.remove();
			// Show the bot's reply
			appendMessage("bot", replyText);
		})
		// Handle network errors, JSON parse errors, and API errors
		.catch(function (error) {
			// Remove loading message
			loadingElement.remove();
			// Default error text
			var errorText = "Error";
			// Use Error.message when available
			if (error && typeof error.message === "string") {
				// Take the message
				errorText = error.message;
			} else {
				// Convert anything else to string
				errorText = String(error);
			}
			// Show the error to the user
			appendMessage("bot", "Error: " + errorText);
		});
};
