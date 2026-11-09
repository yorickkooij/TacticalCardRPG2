using System.Collections.Generic;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using System;
using GameManagement.GameObjects;

namespace GameManagement
{
    public class TurnPhaseManager
    {
        protected TurnPhase current;
        public TurnPhase Current { get { return current; } }

        public void Update(GameTime gameTime)
        {
            if (current.isExiting) NextPhase();
            current.Update(gameTime);
        }

        public void NextPhase()
        {
            current.Exit();
            current = current.NextPhase;
            current.Activate();
        }
    }
}
