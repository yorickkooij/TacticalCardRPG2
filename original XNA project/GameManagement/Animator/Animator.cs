using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using GameManagement.GameObjects;
using Microsoft.Xna.Framework;

namespace GameManagement.Animators
{
    public delegate void VoidDelegate();
    public class AnimatorSystem
    {
        List<Animator> animators = new List<Animator>(), addlist = new List<Animator>();
        public void Update(GameTime gameTime)
        {
            foreach (Animator r in addlist) animators.Add(r);
            addlist.Clear();
            List<Animator> remove = new List<Animator>();
            foreach (Animator r in animators) { r.Update(gameTime); if (r.delete)remove.Add(r); }
            foreach (Animator r in remove) animators.Remove(r);
        }
        public void Add(Animator r)
        {
            addlist.Add(r);
        }
    }

    public class Animator
    {
        public bool delete;
        public bool pause = false;
        float timeleft, totaltime;
        Func<float, float> function;
        Action<float> setTo;
        Action done;
        public Animator(float duration, Func<float, float> tweeningFunction, Action<float> setVariableTo, Action whenDone = null)
        {
            timeleft = duration;
            totaltime = duration;
            function = tweeningFunction;
            setTo = setVariableTo;
            done = whenDone;
            GameStateManager.Get.CurrentGameState.animators.Add(this);
        }
        public virtual void Update(GameTime gameTime)
        {
            if (pause)
                return;
            timeleft -= (float)gameTime.ElapsedGameTime.TotalSeconds;
            if (setTo != null) setTo(function(1 - timeleft / totaltime));
            if (timeleft < 0)
            {
                delete = true;
                if (setTo != null) setTo(function(1));
                if (done != null) done();
            }
        }
        public virtual void End()
        {
            delete = true;
        }
    }
    public class Waiter : Animator
    {
        public Waiter(float duration, Action whenDone)
            : base(duration, null, null, whenDone)
        {
        }
    }
    public class NextTick : Waiter
    {
        public NextTick(Action whenDone)
            : base(0, whenDone)
        {
        }
    }
}
