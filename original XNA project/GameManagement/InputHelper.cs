using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Input;
using System.Collections.Generic;
using System;

namespace GameManagement
{
public class InputHelper
{
    protected MouseState currentMouseState, previousMouseState;
    protected KeyboardState currentKeyboardState, previousKeyboardState;
    protected GamePadState currentGamePadState, previousGamePadState;
    protected int previousScrollValue = 0, currentScrollValue = 0;
    protected Vector2 scale;
    static InputHelper instance;
    string typedText;

    /// <summary>
    /// Create the inputhelper
    /// </summary>
    public InputHelper()
    {
        scale = Vector2.One;
        KeyGrabber.InboundCharEvent += (inboundCharacter) =>
        {
            //Only append characters that exist in the spritefont.
            if (inboundCharacter < 32)
                return;

            if (inboundCharacter > 126)
                return;

            typedText += inboundCharacter;
        };
    }

    /// <summary>
    /// Returns the current instance of the inputhelper
    /// </summary>
    public static InputHelper Get
    {
        get
        {
            if (instance == null)
                instance = new InputHelper();
            return instance;
        }
    }


    /// <summary>
    /// Update the inputhelper
    /// </summary>
    string lasttyped = "";
    public void Update(GameTime gameTime)
    {
        previousMouseState = currentMouseState;
        previousKeyboardState = currentKeyboardState;
        currentMouseState = Mouse.GetState();
        currentKeyboardState = Keyboard.GetState( );
        previousScrollValue = currentScrollValue;
        currentScrollValue = currentMouseState.ScrollWheelValue;
        if (typedText == lasttyped)
            typedText = "";
        lasttyped = typedText;
    }
    public string TypedText()
    {
        string returnstring = typedText;
        typedText = "";
        return returnstring;
    }

    /// <summary>
    /// Set the scale
    /// </summary>
    public Vector2 Scale
    {
        get { return scale; }
        set { scale = value; }
    }


    public char CharPressed()
    {
        char c;
        KeysToChars.TryConvertKeyboardInput(currentKeyboardState, previousKeyboardState, out c);
        return c;
    }
    /// <summary>
    /// Gets the scroll value of the middle mouse wheel
    /// </summary>
    public int ScrollValue
    {
        get { return Math.Sign(currentScrollValue - previousScrollValue); }
    }

    /// <summary>
    /// Get the current mouseposition
    /// </summary>
    public Vector2 MPos
    {
        get { return new Vector2(currentMouseState.X, currentMouseState.Y) / scale; }
    }
    public Point MPosPoint
    {
        get { return new Point((int)(currentMouseState.X / scale.X), (int)(currentMouseState.Y / scale.Y)); }
    }
    public Vector2 PrevMPos
    {
        get { return new Vector2(previousMouseState.X, previousMouseState.Y) / scale; }
    }
    /// <summary>
    /// Get the pressed state of the left mouse button
    /// </summary>
    /// <returns>Returns true if the left mouse button is pressed</returns>
    public bool MouseLeftButtonPressed()
    {
        return currentMouseState.LeftButton == ButtonState.Pressed && previousMouseState.LeftButton == ButtonState.Released;
    }

    public bool MouseLeftButtonReleased()
    {
        return currentMouseState.LeftButton == ButtonState.Released && previousMouseState.LeftButton == ButtonState.Pressed;
    }

    public bool MouseLeftButtonDown()
    {
        return currentMouseState.LeftButton == ButtonState.Pressed;
    }

    public bool MouseRightButtonPressed()
    {
        return currentMouseState.RightButton == ButtonState.Pressed && previousMouseState.RightButton == ButtonState.Released;
    }

    public bool MouseRightButtonReleased()
    {
        return currentMouseState.RightButton == ButtonState.Released && previousMouseState.RightButton == ButtonState.Pressed;
    }
    public bool MouseRightButtonDown()
    {
        return currentMouseState.RightButton == ButtonState.Pressed;
    }
    public int MouseScroll()
    {
        return currentMouseState.ScrollWheelValue - previousMouseState.ScrollWheelValue;
    }

    /// <summary>
    /// Get if the key "k" is pressed
    /// </summary>
    /// <param name="k">The key that you want to check the state for</param>
    /// <returns></returns>
    public bool KeyPressed(Keys k)
    {
        return currentKeyboardState.IsKeyDown(k) && previousKeyboardState.IsKeyUp(k);
    }
    public bool KeyReleased(Keys k)
    {
        return currentKeyboardState.IsKeyUp(k) && previousKeyboardState.IsKeyDown(k);
    }
    /// <summary>
    /// Get if the button "b" is pressed
    /// </summary>
    /// <param name="b"></param>
    /// <returns></returns>
    public bool KeyPressed(Buttons b)
    {
        return currentGamePadState.IsButtonDown(b) && previousGamePadState.IsButtonUp(b);
    }

    /// <summary>
    /// Get if any of the key in the list is pressed
    /// </summary>
    /// <param name="keys">A list containing all the keys that need to be checked</param>
    /// <returns>True if any key has been pressed, false otherwise</returns>
    public bool KeyPressed( List<Keys> keys )
    {
        foreach ( Keys k in keys )
            if ( KeyPressed(k) )
                return true;
        return false;
    }

    /// <summary>
    /// Get if any of the buttons in the given list are pressed
    /// </summary>
    /// <param name="buttons">The list of buttons you want to check</param>
    /// <returns></returns>
    public bool KeyPressed(List<Buttons> buttons)
    {
        foreach (Buttons b in buttons)
            if (KeyPressed(b))
                return true;
        return false;
    }

    /// <summary>
    /// Get if the key "k" is down
    /// </summary>
    /// <param name="k">The key that you want to check if it's down</param>
    /// <returns></returns>
    public bool IsKeyDown(Keys k)
    {
        return currentKeyboardState.IsKeyDown(k);
    }

    /// <summary>
    /// Get if any key in the list is down
    /// </summary>
    /// <param name="keys">The list containing all the characters that need to be down</param>
    /// <returns>True if any key of the keys is down, false if none</returns>
    public bool IsKeyDown( List<Keys> keys )
    {
        foreach ( Keys k in keys )
            if ( IsKeyDown(k) )
                return true;
        return false;
    }

    /// <summary>
    /// Get if the key "k" was down in the previous keyboardstate
    /// </summary>
    /// <param name="k">They key that was down</param>
    /// <returns>True if the key was down, false otherwise</returns>
    public bool WasKeyDown(Keys k)
    {
        return previousKeyboardState.IsKeyDown(k);
    }

    /// <summary>
    /// Get if the button "b" was down in the previous keyboardstate
    /// </summary>
    /// <param name="b"></param>
    /// <returns></returns>
    public bool WasKeyDown(Buttons b)
    {
        return previousGamePadState.IsButtonDown(b);
    }

    /// <summary>
    /// Get if any key in the list is down
    /// </summary>
    /// <param name="keys">List of keys that need to be down</param>
    /// <returns>True if any of the keys were down, false if none</returns>
    public bool WasKeyDown( List<Keys> keys )
    {
        foreach ( Keys k in keys )
            if ( WasKeyDown(k) )
                return true;
        return false;
    }

    /// <summary>
    /// Get if any button in the list was down
    /// </summary>
    /// <param name="buttons"></param>
    /// <returns></returns>
    public bool WasKeyDown(List<Buttons> buttons)
    {
        foreach (Buttons b in buttons)
            if (WasKeyDown(b))
                return true;
        return false;
    }

    /// <summary>
    /// Get if any key is pressed
    /// </summary>
    public bool AnyKeyPressed
    {
        get { return currentKeyboardState.GetPressedKeys().Length > 0 && previousKeyboardState.GetPressedKeys().Length == 0; }
    }
}
}