using System.Collections.Generic;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using System;

namespace GameManagement
{
public class GameStateManager
{
    Dictionary<string, GameState> gameStates;
    GameState currentGameState;
    GameState nextGameState;
    static GameStateManager instance;

    TimeSpan fadeTime = TimeSpan.FromMilliseconds(250);
    TimeSpan curTime = TimeSpan.FromSeconds(0);

    int dir = 0;

    /// <summary>
    /// Create a new GameStateManager
    /// </summary>
    GameStateManager()
    {
        gameStates = new Dictionary<string, GameState>();
        currentGameState = null;
    }

    /// <summary>
    /// Add a gamestate to the gamestate manager
    /// </summary>
    /// <param name="name">The name of the gamestate</param>
    /// <param name="state">The object/class that contains the gamestate (must implement IGameLoopObject)</param>
    public void AddGameState(string name, GameState state)
    {
        gameStates[name] = state;
    }

    /// <summary>
    /// Get the gamestate with the given name
    /// </summary>
    /// <param name="name">The name of the gamestate you want to find</param>
    /// <returns>The gamestate with the given name</returns>
    public GameState getGameState(string name)
    {
        if (name == null)
            return GameStateManager.instance.currentGameState;
        return gameStates[name];
    }

    /// <summary>
    /// Set a given gamestate
    /// </summary>
    /// <param name="name"></param>
    /// <param name="state"></param>
    public void SetGameState(string name, GameState state)
    {
        if (name != null)
            gameStates[name] = state;
    }


    /// <summary>
    /// Get of set the name of the current gamestate
    /// </summary>
    public string CurrentGameStateName
    {
        get
        {
            foreach (KeyValuePair<string, GameState> pair in gameStates)
            {
                if (pair.Value == currentGameState)
                    return pair.Key;
            }
            return "";
        }
        set
        {
            if (gameStates.ContainsKey(value))
            {
                dir = -1;
                nextGameState = gameStates[value];
            }
            else
                throw new KeyNotFoundException("Could not find game state: " + value);
        }
    }
    // Explicitly does not activate, it is used to set the gamestate as active on creation. This ensures that created Waiters and Animators are assigned to the right gamestate.
    public void ForceCurrentGameState(GameState state)
    {
        dir = 1;
        currentGameState = state;
    }

    /// <summary>
    /// Get the current gamestate
    /// </summary>
    public GameState CurrentGameState
    {
        get
        {
            return currentGameState;
        }
        set
        {
            CurrentGameStateName = value.Name;
        }
    }

    /// <summary>
    /// Get the instance of the gamestatemanager
    /// </summary>
    public static GameStateManager Get
    {
        get
        {
            if (instance == null)
            {
                instance = new GameStateManager();
            }
            return instance;
        }
    }

    /// <summary>
    /// Update the current gamestate
    /// </summary>
    public void Update(GameTime gameTime)
    {
        if (dir < 0)
        {
            curTime -= gameTime.ElapsedGameTime;
        } else if (dir > 0)
        {
            curTime += gameTime.ElapsedGameTime;
        }

        if (curTime.TotalMilliseconds < 0)
        {
            dir = 1;
            nextGameState.onActivation();
            currentGameState = nextGameState;
        }

        if (curTime.TotalSeconds > fadeTime.TotalSeconds)
        {
            dir = 0;
            curTime = fadeTime;
        }


        if (currentGameState != null)
            currentGameState.Update(gameTime);
    }

    /// <summary>
    /// Draw the current gamestate
    /// </summary>
    /// <param name="gameTime"></param>
    public void Draw(GameTime gameTime, SpriteBatch spriteBatch)
    {
        if (currentGameState != null)
            currentGameState.Draw(gameTime, spriteBatch);

        //spriteBatch.Draw(DrawingHelper.pixel, new Rectangle(0, 0, GameEnvironment.Resolution.X, GameEnvironment.Resolution.Y), Color.Black * (1f - (float)(curTime.TotalSeconds / fadeTime.TotalSeconds)));
    }

    /// <summary>
    /// Reset the current gamestate
    /// </summary>
    public void Reset()
    {
        if (currentGameState != null)
            currentGameState.Reset();
    }

    /// <summary>
    /// Get an array containing all gamestates
    /// </summary>
    public GameState[] GameStates
    {
        get
        {
            GameState[] stateArray = new GameState[gameStates.Count];
            gameStates.Values.CopyTo(stateArray, 0);
            return stateArray;
        }
    }

    public void ResetGameState(string name, GameState newGameState)
    {
        if (gameStates.ContainsKey(name))
        {
            gameStates[name] = newGameState;
        }
    }
}

}