# Dynamic Survey Builder

This project is a web-based, drag-and-drop survey form builder created with React. It allows users to visually construct complex surveys, add conditional logic, preview them in real-time, and save/load their work using browser storage.

The application uses a hybrid architecture, combining a custom React-based builder interface with the powerful SurveyJS library for rendering the final survey.

## Key Features

*   **Drag & Drop Interface**: Easily build forms by dragging questions from a predefined pool onto a canvas.
*   **Question Pool**: A list of common question types (Text, Checkbox, Rating, Matrix, etc.) ready to be used.
*   **Custom Questions**: A modal interface to create new, user-defined questions with specific types and choices.
*   **Reordering**: Sort and reorder questions on the canvas.
*   **Question Grouping**: Group related questions together under a common heading.
*   **Advanced Logic Editor**:
    *   **Conditional Visibility/Enablement**: Show or enable a question based on the answer to a previous question.
    *   **Repeat Logic**: Dynamically repeat a question based on a numeric answer from a previous question.
*   **Live Preview Mode**: Render and interact with the form exactly as an end-user would, powered by SurveyJS.
*   **Save & Load**: Persist form designs to the browser's `localStorage` and load them back later.

## Core Technologies

*   **React**: The core UI library.
*   **@dnd-kit**: A modern, lightweight library for drag-and-drop functionality.
*   **SurveyJS**: A powerful library for rendering and running surveys from a JSON schema.
*   **ReactDOM Portals**: Used for rendering modals outside of the main component hierarchy.

## Project Structure

/src
├── components/         # Reusable React components
│   ├── DynamicFormBuilder.jsx  # Main builder interface orchestrator
│   ├── FormCanvas.jsx          # The dropzone for form fields
│   ├── FormRenderer.jsx        # The SurveyJS preview component
│   ├── QuestionPoolPanel.jsx   # The left panel with draggable questions
│   ├── LogicEditor.jsx         # Modal for adding conditional logic
│   ├── CustomQuestionModal.jsx # Modal for creating new questions
│   ├── EditQuestionModal.jsx   # Modal for editing existing questions
│   └── SaveLoadModal.jsx       # Modal for saving and loading forms
│
├── utils/              # Helper functions and adapters
│   ├── idGenerator.js        # Generates unique IDs for questions
│   └── surveyJsAdapter.js    # Translates internal format to SurveyJS JSON
│
├── App.jsx             # Main application component, manages state
├── App.css             # Main application styles
├── questions.js        # Defines the pre-set questions in the pool
└── main.jsx            # Application entry point

## Getting Started

1.  Clone the repository.
2.  Install dependencies: `npm install`
3.  Start the development server: `npm run dev`