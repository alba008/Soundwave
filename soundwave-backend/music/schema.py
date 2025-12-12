# music/schema.py

from __future__ import annotations

from datetime import datetime
from typing import List, Optional

import strawberry
import strawberry_django
from strawberry import ID
from strawberry.types import Info
from strawberry.file_uploads import Upload

from django.contrib.auth import get_user_model
from django.db.models import Sum

from .models import (
    ArtistProfile,
    Track,
    Playlist,
    Comment,
    Like,
    Follow,
    TrackPlay,
)

User = get_user_model()


# ---------- GraphQL Types ----------


@strawberry_django.type(User)
class UserType:
    id: ID
    username: str


@strawberry_django.type(ArtistProfile)
class ArtistProfileType:
    id: ID
    display_name: str
    bio: str
    location: str
    user: UserType


@strawberry_django.type(Track)
class TrackType:
    id: ID
    title: str
    description: str
    genre: str
    audio_file: str
    cover_image: Optional[str]
    owner: UserType
    is_public: bool

    # existing counts (for Home/Browse)
    @strawberry.field(name="likesCount")
    def likes_count(self) -> int:
        return self.likes.count()

    @strawberry.field(name="commentsCount")
    def comments_count(self) -> int:
        return self.comments.count()

    # NEW: total plays
    @strawberry.field(name="playsCount")
    def plays_count(self) -> int:
        return self.plays.count()

    # NEW: when current user liked this track (for Library -> Liked)
    @strawberry.field(name="likedAt")
    def liked_at(self, info: Info) -> Optional[datetime]:
        user = info.context.request.user
        if not user.is_authenticated:
            return None
        like = self.likes.filter(user=user).order_by("-created_at").first()
        return like.created_at if like else None

    # NEW: when current user last played this track (for Library -> History)
    @strawberry.field(name="lastPlayedAt")
    def last_played_at(self, info: Info) -> Optional[datetime]:
        user = info.context.request.user
        if not user.is_authenticated:
            return None
        play = self.plays.filter(user=user).order_by("-played_at").first()
        return play.played_at if play else None


@strawberry_django.type(Playlist)
class PlaylistType:
    id: ID
    name: str
    description: str
    owner: UserType

    # GraphQL uses camelCase names for the frontend
    @strawberry.field(name="isPublic")
    def is_public_field(self) -> bool:
        return self.is_public

    @strawberry.field(name="coverImage")
    def cover_image_field(self) -> Optional[str]:
        if self.cover_image:
            try:
                return self.cover_image.url
            except Exception:
                return str(self.cover_image)
        return None

    @strawberry.field(name="trackCount")
    def track_count_field(self) -> int:
        return self.tracks.count()

    @strawberry.field(name="durationLabel")
    def duration_label_field(self) -> str:
        """
        Human-readable total duration using Track.duration_seconds.
        """
        total_seconds = (
            self.tracks.aggregate(
                total=Sum("duration_seconds")
            ).get("total")
            or 0
        )
        if total_seconds <= 0:
            return "—"
        minutes, _ = divmod(total_seconds, 60)
        hours, minutes = divmod(minutes, 60)
        if hours:
            return f"{hours} hr {minutes} min"
        return f"{minutes} min"

    @strawberry.field
    def tracks(self, info: Info) -> List[TrackType]:
        # Simple order for now
        return list(
            Track.objects.filter(playlists=self).order_by("id")
        )


@strawberry_django.type(Comment)
class CommentType:
    id: ID
    text: str
    user: UserType
    track: TrackType


# ---------- Helper Payload Types ----------


@strawberry.type
class CreatePlaylistPayload:
    playlist: PlaylistType


@strawberry.type
class SimpleResult:
    success: bool


# ---------- Queries ----------


@strawberry.type
class Query:
    @strawberry.field
    def tracks(self, info: Info) -> List[TrackType]:
        """
        All public tracks (for Discover/Stream/Browse).
        """
        return Track.objects.filter(is_public=True).select_related("owner")

    @strawberry.field
    def track(self, info: Info, id: ID) -> Optional[TrackType]:
        """
        Single public track by ID.
        """
        try:
            return Track.objects.select_related("owner").get(
                pk=id, is_public=True
            )
        except Track.DoesNotExist:
            return None

    @strawberry.field
    def me(self, info: Info) -> Optional[UserType]:
        """
        Currently authenticated user.
        """
        user = info.context.request.user
        if user.is_authenticated:
            return user
        return None

    @strawberry.field
    def playlists(self, info: Info) -> List[PlaylistType]:
        """
        All public playlists.
        """
        return Playlist.objects.filter(is_public=True).select_related("owner")

    @strawberry.field
    def tracks_by_user(self, info: Info, user_id: ID) -> List[TrackType]:
        """
        Public tracks for a specific user (profile page).
        """
        return Track.objects.filter(owner_id=user_id, is_public=True)

    # ---------- Library queries ----------

    @strawberry.field(name="myPlaylists")
    def my_playlists(self, info: Info) -> List[PlaylistType]:
        """
        Playlists owned by the current user (Library).
        """
        user = info.context.request.user
        if not user.is_authenticated:
            return []
        return list(Playlist.objects.filter(owner=user))

    @strawberry.field(name="likedTracks")
    def liked_tracks(self, info: Info) -> List[TrackType]:
        """
        Tracks liked by the current user (Library -> Liked).
        """
        user = info.context.request.user
        if not user.is_authenticated:
            return []
        qs = (
            Track.objects.filter(likes__user=user)
            .distinct()
            .order_by("-likes__created_at")
        )
        return list(qs)

    @strawberry.field(name="listeningHistory")
    def listening_history(self, info: Info) -> List[TrackType]:
        """
        Tracks the user has played recently (Library -> History).
        """
        user = info.context.request.user
        if not user.is_authenticated:
            return []
        qs = (
            Track.objects.filter(plays__user=user)
            .distinct()
            .order_by("-plays__played_at")[:200]
        )
        return list(qs)


# ---------- Mutations ----------


@strawberry.type
class Mutation:
    # ---- Auth (simple signup) ----
    @strawberry.mutation
    def create_user(self, username: str, password: str) -> UserType:
        """
        Simple user creation. Later you can replace with full auth flow.
        """
        user = User.objects.create_user(username=username, password=password)
        return user

    # ---- Tracks ----
    @strawberry.mutation
    def create_track(
        self,
        info: Info,
        title: str,
        description: Optional[str] = "",
        genre: Optional[str] = "",
        audio_file: Upload | None = None,
        cover_image: Upload | None = None,
        is_public: bool = True,
    ) -> TrackType:
        """
        Upload a new track (audio required, cover optional).
        """
        request = info.context.request
        user = request.user
        if not user.is_authenticated:
            raise Exception("Authentication required")

        if audio_file is None:
            raise Exception("audio_file is required")

        track = Track(
            owner=user,
            title=title,
            description=description or "",
            genre=genre or "",
            is_public=is_public,
        )

        # Save audio and cover to Django's storage
        track.audio_file.save(audio_file.name, audio_file, save=False)
        if cover_image is not None:
            track.cover_image.save(cover_image.name, cover_image, save=False)

        track.save()
        return track

    @strawberry.mutation
    def like_track(self, info: Info, track_id: ID) -> bool:
        """
        Like a track.
        """
        user = info.context.request.user
        if not user.is_authenticated:
            raise Exception("Authentication required")

        track = Track.objects.get(pk=track_id)
        Like.objects.get_or_create(user=user, track=track)
        return True

    @strawberry.mutation
    def unlike_track(self, info: Info, track_id: ID) -> SimpleResult:
        """
        Remove like from a track.
        Frontend expects: unlikeTrack(trackId) { success }
        """
        user = info.context.request.user
        if not user.is_authenticated:
            return SimpleResult(success=False)

        track = Track.objects.get(pk=track_id)
        Like.objects.filter(user=user, track=track).delete()
        return SimpleResult(success=True)

    # ---- Comments ----
    @strawberry.mutation
    def add_comment(self, info: Info, track_id: ID, text: str) -> CommentType:
        """
        Add a comment to a track.
        """
        user = info.context.request.user
        if not user.is_authenticated:
            raise Exception("Authentication required")

        track = Track.objects.get(pk=track_id)
        comment = Comment.objects.create(user=user, track=track, text=text)
        return comment

    # ---- Playlists ----
    @strawberry.mutation(name="createPlaylist")
    def create_playlist(
        self,
        info: Info,
        name: str,
        description: Optional[str] = "",
        is_public: bool = True,
    ) -> CreatePlaylistPayload:
        """
        Create a new playlist.
        Frontend expects: createPlaylist(...) { playlist { ... } }
        """
        user = info.context.request.user
        if not user.is_authenticated:
            raise Exception("Authentication required")

        playlist = Playlist.objects.create(
            owner=user,
            name=name,
            description=description or "",
            is_public=is_public,
        )
        return CreatePlaylistPayload(playlist=playlist)

    @strawberry.mutation
    def add_track_to_playlist(
        self,
        info: Info,
        playlist_id: ID,
        track_id: ID,
    ) -> PlaylistType:
        """
        Add a track to an existing playlist owned by the current user.
        """
        user = info.context.request.user
        if not user.is_authenticated:
            raise Exception("Authentication required")

        playlist = Playlist.objects.get(pk=playlist_id, owner=user)
        track = Track.objects.get(pk=track_id)
        playlist.tracks.add(track)
        return playlist

    # ---- Follow ----
    @strawberry.mutation
    def follow_user(self, info: Info, user_id: ID) -> bool:
        """
        Follow another user (for 'Stream' / 'Who to follow').
        """
        me = info.context.request.user
        if not me.is_authenticated:
            raise Exception("Authentication required")

        if str(me.id) == str(user_id):
            # can't follow yourself
            return False

        target = User.objects.get(pk=user_id)
        Follow.objects.get_or_create(follower=me, following=target)
        return True

    @strawberry.mutation
    def unfollow_user(self, info: Info, user_id: ID) -> bool:
        """
        Unfollow a user.
        """
        me = info.context.request.user
        if not me.is_authenticated:
            raise Exception("Authentication required")

        Follow.objects.filter(follower=me, following_id=user_id).delete()
        return True

    # ---- Play logging (for listening history / stats) ----
    @strawberry.mutation(name="recordPlay")
    def record_play(self, info: Info, track_id: ID) -> SimpleResult:
        """
        Record that the current user played a track.
        This powers listeningHistory + playsCount.
        """
        user = info.context.request.user
        if not user.is_authenticated:
            return SimpleResult(success=False)

        TrackPlay.objects.create(user=user, track_id=track_id)
        return SimpleResult(success=True)
