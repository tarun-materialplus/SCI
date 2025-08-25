# Project Architecture

This document outlines the core architectural concepts of the Dynamic Survey Builder.

## The Hybrid Approach: Builder + Renderer

The key architectural decision in this project is the separation of the **Form Building** experience from the **Form Rendering** engine.

1.  **Custom Builder**: The entire "Build   Mode" is a custom React application. We use the `@dnd-kit` library to provide a highly interactive and user-friendly drag-and-drop interface. This gives us full control over the look, feel, and features of the form creation process (e.g., logic editor, reordering, custom question modals).

2.  **SurveyJS Renderer**: The "Preview Mode" delegates the rendering and survey logic to the powerful, open-source **SurveyJS** library. This avoids reinventing the wheel for complex tasks like validation, conditional logic execution, multi-page rendering, and data submission.

This hybrid approach gives us the best of both worlds: a bespoke, user-friendly creation experience and a robust, feature-rich final product.

## The Bridge: `surveyJsAdapter.js`

The most critical piece of this architecture is the translator that connects our custom builder to the SurveyJS renderer. This is the sole responsibility of the `surveyJsAdapter.js` file.

It contains the `translateToSurveyJS` function, which takes the `formFields` array (our internal application state) and converts it into the specific JSON schema that SurveyJS understands. This translation includes:
*   Mapping our `id` to the SurveyJS `name` property.
*   Mapping our `title` to the SurveyJS `title` property.
*   Passing through properties like `choices`, `rows`, and `columns`.
*   Correctly formatting conditional logic strings (e.g., `{question1} = 'value'`).
*   Converting our custom `repeat` logic into a SurveyJS `paneldynamic` question.

## Core Data Flow

1.  **State Management**: The primary application state is the `formFields` array, which is managed by the main `App.jsx` component. This array holds the complete definition of the form being built.

2.  **Building the Form**:
    *   The `DynamicFormBuilder` component orchestrates the build process.
    *   A user drags a question from the `QuestionPoolPanel`.
    *   The `handleDragEnd` function in `DynamicFormBuilder` catches the drop event.
    *   A **new unique ID** is generated for the new question, and it's added to the `formFields` state.
    *   The `FormCanvas` re-renders with the new question.

3.  **Applying Logic**:
    *   The user clicks "Add Logic" on a question in the `FormCanvas`, opening the `LogicEditor` modal.
    *   The `LogicEditor` modifies the specific question object in the `formFields` array by adding properties like `visibleIf`, `enableIf`, or `repeat`.

4.  **Previewing the Form**:
    *   The user switches to "Preview Mode".
    *   The `App` component now renders the `FormRenderer` component, passing it the `formFields` state.
    *   `FormRenderer` first groups the questions by their `group` property.
    *   It then passes the grouped questions to `translateToSurveyJS` to get the final SurveyJS JSON.
    *   This JSON is fed into the SurveyJS `<Survey>` component, which handles the rest.

## Persistence

Form data is persisted using the browser's `localStorage`.
*   `savedFormsIndex`: An array of objects (`{ name, savedAt }`) that acts as an index of all saved forms.
*   `form_{formName}`: A separate `localStorage` item for each saved form, containing the JSON string of the `formFields` array for that specific form.

This approach keeps the index small and fast to load while storing the larger form data separately.