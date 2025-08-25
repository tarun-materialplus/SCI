# Component Guide

This guide describes the role and responsibility of each major component in the project.

### `App.jsx`

The root component of the application.
*   **Responsibilities**:
    *   Manages the primary application state: `formFields` (the array of questions) and `mode` ('build' or 'preview').
    *   Acts as the orchestrator, deciding whether to render the `DynamicFormBuilder` or the `FormRenderer`.
    *   Contains the logic for saving and loading forms from `localStorage`.
    *   Manages the visibility of the `SaveLoadModal`.

### `DynamicFormBuilder.jsx`

The main container for the entire form-building experience.
*   **Responsibilities**:
    *   Initializes the `@dnd-kit` `DndContext`.
    *   Implements the `handleDragEnd` logic, which is the core of the drag-and-drop functionality. This function differentiates between:
        1.  Reordering existing fields within the `FormCanvas`.
        2.  Adding a new field from the `QuestionPoolPanel` to the canvas.
    *   Orchestrates the `QuestionPoolPanel` and `FormCanvas` components.

### `FormCanvas.jsx`

The main area where the user's form is visually represented.
*   **Responsibilities**:
    *   Acts as the droppable area (`useDroppable`) for new and existing questions.
    *   Renders the list of `SortableFormField` components.
    *   Uses `@dnd-kit`'s `SortableContext` to enable reordering.
    *   Manages the "Group Questions" feature and its corresponding modal.
    *   Renders questions inside their designated groups.

### `SortableFormField` (Internal to `FormCanvas.jsx`)

Represents a single question card within the `FormCanvas`.
*   **Responsibilities**:
    *   Is both draggable (`useSortable`) and sortable.
    *   Displays the question's title and a simplified preview of its input type.
    *   Shows a "Logic applied" indicator if conditional logic exists.
    *   Provides action buttons: "Edit", "Add Logic", and "Remove".
    *   Manages the state for the `LogicEditor` and `EditQuestionModal` for that specific field.

### `FormRenderer.jsx`

The component responsible for displaying the live survey preview.
*   **Responsibilities**:
    *   Takes the `formSchema` (`formFields`) as a prop.
    *   Groups questions based on the `group` property into SurveyJS `panel` elements.
    *   Uses the `translateToSurveyJS` utility to convert the schema into a SurveyJS-compatible JSON object.
    *   Initializes the SurveyJS `Model` with this JSON.
    *   Renders the SurveyJS `<Survey>` component.
    *   Defines a callback (`onComplete`) to display the survey results.

### `LogicEditor.jsx`

A complex modal for defining conditional and repeat logic for a question.
*   **Responsibilities**:
    *   Allows the user to switch between "Conditional Logic" and "Repeat Logic".
    *   For conditional logic, it allows building rules (`visibleIf`, `enableIf`) based on the values of preceding questions.
    *   For repeat logic, it allows the user to select a preceding number-based question to control how many times the current question is repeated.
    *   Updates the corresponding question object in the `formFields` state when the logic is saved.

### Modals (`CustomQuestionModal`, `EditQuestionModal`, `SaveLoadModal`)

Each modal is a self-contained unit rendered using a `ReactDOM.createPortal`.
*   **Responsibilities**:
    *   **CustomQuestionModal**: Provides a form to define a new question from scratch, including its type, title, and choices/matrix properties.
    *   **EditQuestionModal**: Similar to the custom modal, but pre-filled with the data of an existing question to allow for modifications.
    *   **SaveLoadModal**: Provides the UI for naming and saving a form, as well as listing, loading, and deleting existing forms from `localStorage`.